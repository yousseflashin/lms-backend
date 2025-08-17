const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const comparePassword = require("../../../utils/comparePassword");
const hashPassword = require("../../../utils/hashPassword");
const logger = require("../../../configs/logger");
const { getImageFolder } = require("../../../utils/storageCreation");
const fs = require("fs").promises;
const path = require("path");

const updateMeController = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      firstName,
      lastName,
      studentPhone,
      parentPhone,
      currentPassword,
      newPassword,
    } = req.body;

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        studentPhone: true,
        parentPhone: true,
        avatarUrl: true,
        passwordHash: true,
      },
    });

    if (!user) {
      return ApiError(res, "User not found.", HTTP_400_BAD_REQUEST);
    }

    // Handle password update
    let updatedPasswordHash = undefined;
    if (newPassword) {
      if (!currentPassword) {
        return ApiError(
          res,
          "Current password is required to update password.",
          HTTP_400_BAD_REQUEST
        );
      }

      const isMatch = await comparePassword(currentPassword, user.passwordHash);
      if (!isMatch) {
        return ApiError(
          res,
          "Current password is incorrect.",
          HTTP_400_BAD_REQUEST
        );
      }

      updatedPasswordHash = await hashPassword(newPassword);
    }

    // Prepare update data
    let updateData = {
      firstName: firstName ?? user.firstName,
      lastName: lastName ?? user.lastName,
      studentPhone: studentPhone ?? user.studentPhone,
      parentPhone: parentPhone ?? user.parentPhone,
      ...(updatedPasswordHash && { passwordHash: updatedPasswordHash }),
    };

    // Handle avatar upload if provided
    if (req.file) {
      const type = "users";
      try {
        const { absolutePath, relativePath } = await getImageFolder(type, user.id);
        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        updateData.avatarUrl = finalRelative;
      } catch (err) {
        logger.error(`Avatar move error for user ${user.id}: ${err.message}`);
      }
    }

    // Update user data
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        studentPhone: true,
        parentPhone: true,
        avatarUrl: true,
      },
    });

    return ApiSuccess(
      res,
      updatedUser,
      "Profile updated successfully.",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error(`UpdateMe error: ${error.message}`);
    return ApiError(
      res,
      "Failed to update profile, please try again later.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = updateMeController;
