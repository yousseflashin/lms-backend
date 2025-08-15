const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const hashPassword = require("../../../utils/hashPassword");
const logger = require("../../../configs/logger");
const {getImageFolder} = require("../../../utils/storageCreation");
const fs = require("fs").promises;
const path = require("path");

const registerController = async (req, res) => {
  try {
    const { email, firstName, lastName, studentPhone, parentPhone, password } = req.body;
    const hashedPassword = await hashPassword(password);

    // 1. Create user
    const user = await prisma.user.create({
      data: {
        email,
        firstName,
        lastName,
        studentPhone,
        parentPhone,
        passwordHash: hashedPassword,
      }
    });

    // 2. If avatar was uploaded
    if (req.file) {
      const type = "users";

      // Run movement async in background, don't block response
      (async () => {
        try {
          const folderPath = await getImageFolder(type, user.id); // userId now exists
          const finalPath = path.join(folderPath, req.file.filename);
          await fs.rename(req.file.path, finalPath); // async move
          await prisma.user.update({
            where: { id: user.id },
            data: { avatarUrl: finalPath }
          });
        } catch (err) {
          logger.error(`Avatar move error for user ${user.id}: ${err.message}`);
        }
      })();
    }

    // Respond immediately, avatar move continues in background
    return ApiSuccess(res, user, "User registered successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Register error: ${error.message}`);
    return ApiError(
      res,
      "Failed to create user, please try again later.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};


module.exports = registerController;
