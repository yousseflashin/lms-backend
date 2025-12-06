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

// Helper to check non-empty values
const isNonEmpty = (value) =>
  value !== undefined && value !== null && value.toString().trim() !== "";

const updateMeController = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const {
      firstName,
      lastName,
      studentPhone,
      parentPhone,
      gender,
      Year_id,
      newPassword,
    } = req.body;

    // Fetch current user
    const user = await prisma.user.findUnique({
      where: { user_id: userId },
      select: {
        user_id: true,
        email: true,
        firstName: true,
        lastName: true,
        studentPhone: true,
        parentPhone: true,
        role: true,
        gender: true,
        gradeLevel: true,
        avatarUrl: true,
        passwordHash: true,
      },
    });

    if (!user) {
      return ApiError(res, "User not found.", HTTP_400_BAD_REQUEST);
    }

    // Build update data dynamically
    let updateData = {
      ...(isNonEmpty(firstName) && { firstName }),
      ...(isNonEmpty(lastName) && { lastName }),
      ...(isNonEmpty(studentPhone) && { studentPhone }),
      ...(isNonEmpty(parentPhone) && { parentPhone }),
      ...(isNonEmpty(gender) && { gender }),
    };

    // Handle password hashing separately if provided
    if (isNonEmpty(newPassword)) {
      updateData.passwordHash = await hashPassword(newPassword);
    }

    // If Year is being updated → also update gradeLevel
    if (isNonEmpty(Year_id)) {
      const year = await prisma.year.findUnique({
        where: { year_id: Year_id },
      });

      if (!year) {
        return ApiError(res, "Year not found.", HTTP_400_BAD_REQUEST);
      }

      updateData.Year_id = Year_id;
      updateData.gradeLevel = year.grade ? year.grade.toString() : year.title;
    }

    // Handle avatar upload
    if (req.file) {
      try {
        const { absolutePath, relativePath } = await getImageFolder("users", user.user_id);
        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        // Optionally delete old avatar if exists
        if (user.avatarUrl) {
          const oldPath = path.join(process.cwd(), user.avatarUrl);
          fs.unlink(oldPath).catch(() => { });
        }

        updateData.avatarUrl = finalRelative;
      } catch (err) {
        logger.error(`Avatar move error for user ${user.user_id}: ${err.message}`);
      }
    }

    // If no fields to update
    if (Object.keys(updateData).length === 0) {
      return ApiSuccess(res, user, "No changes provided.", HTTP_200_SUCCESS);
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { user_id: userId },
      data: updateData,
      select: {
        user_id: true,
        email: true,
        firstName: true,
        lastName: true,
        studentPhone: true,
        parentPhone: true,
        avatarUrl: true,
        role: true,
        gender: true,
        gradeLevel: true,
        Year_id: true,
      },
    });

    return ApiSuccess(res, updatedUser, "Profile updated successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`UpdateMe error: ${error.message}\n${error.stack}`);
    if (error.code === "P2002") {
      return ApiError(res, "Phone number already in use.", HTTP_400_BAD_REQUEST);
    }
    return ApiError(
      res,
      "Failed to update profile, please try again later.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = updateMeController;
