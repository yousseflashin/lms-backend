const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { getImageFolder } = require("../../../utils/storageCreation");
const fs = require("fs").promises;
const path = require("path");
const hashPassword = require("../../../utils/hashPassword");

const registerController = async (req, res) => {
  try {
    const {
      email,
      firstName,
      lastName,
      studentPhone,
      parentPhone,
      gender,
      yearId,     // ✅ now linking user to a Year
      password,
    } = req.body;

    if (!firstName || !lastName || !password || !yearId) {
      return ApiError(res, "Missing required fields.", HTTP_400_BAD_REQUEST);
    }

    // 1. Check if Year exists
    const year = await prisma.year.findUnique({
      where: { year_id: yearId },
      select: { title: true, grade: true }, // get title and grade for username generation
    });
    if (!year) {
      return ApiError(res, "Year not found.", HTTP_400_BAD_REQUEST);
    }

    // 2. Generate base username
    const yearOfJoining = new Date().getFullYear();
    let baseUsername = `${firstName}_${lastName}_${year.grade || "G"}`
      .toLowerCase()
      .replace(/\s+/g, "");

    let counter = 1;
    let finalUsername = `${baseUsername}_${String(counter).padStart(2, "0")}`;
    while (await prisma.user.findUnique({ where: { username: finalUsername } })) {
      counter++;
      finalUsername = `${baseUsername}_${String(counter).padStart(2, "0")}`;
    }

    // 3. Hash the password
    const hashedPassword = await hashPassword(password);

    // 4. Create user
    const user = await prisma.user.create({
      data: {
        username: finalUsername,
        email,
        firstName,
        lastName,
        studentPhone,
        parentPhone,
        gender,
        Year_id: yearId,          // ✅ connect to Year
        gradeLevel: year.grade,   // keep for backwards compatibility
        passwordHash: hashedPassword,
      },
    });

    // 4. Handle avatar upload if provided
    if (req.file) {
      (async () => {
        try {
          const type = "users";
          const { absolutePath, relativePath } = await getImageFolder(
            type,
            user.user_id
          );
          const finalAbsolute = path.join(absolutePath, req.file.filename);
          const finalRelative = path.join(relativePath, req.file.filename);

          await fs.rename(req.file.path, finalAbsolute);

          await prisma.user.update({
            where: { user_id: user.user_id },
            data: { avatarUrl: finalRelative },
          });
        } catch (err) {
          logger.error(`Avatar move error for user ${user.user_id}: ${err.message}`);
        }
      })();
    }

    return ApiSuccess(res, user, "User registered successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Register error: ${error.message}`);
    return ApiError(res, "Failed to create user, please try again later.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = registerController;
