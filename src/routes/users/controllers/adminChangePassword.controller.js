const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_403_FORBIDDEN,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const hashPassword = require("../../../utils/hashPassword");

const adminChangePassword = async (req, res) => {
  try {
    const { user_id, email, username, newPassword } = req.body;
    const adminId = req.user.user_id;

    // Validate that at least one identifier is provided
    if (!user_id && !email && !username) {
      return ApiError(
        res,
        "At least one identifier (user_id, email, or username) must be provided",
        HTTP_400_BAD_REQUEST
      );
    }

    // Validate that newPassword is provided and meets requirements
    if (!newPassword || typeof newPassword !== "string") {
      return ApiError(res, "New password is required", HTTP_400_BAD_REQUEST);
    }

    // Build the where clause based on provided identifiers
    const whereClause = {};
    if (user_id) whereClause.user_id = user_id;
    if (email) whereClause.email = email;
    if (username) whereClause.username = username;

    // Find the target user
    const targetUser = await prisma.user.findFirst({
      where: whereClause,
      select: {
        user_id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
      },
    });

    // Check if user exists
    if (!targetUser) {
      return ApiError(
        res,
        "User not found with the provided identifier(s)",
        HTTP_404_NOT_FOUND
      );
    }
    // Prevent admin from changing their own password (should use update-me)
    if (targetUser.user_id === adminId) {
      return ApiError(
        res,
        "Cannot change your own password",
        HTTP_403_FORBIDDEN
      );
    }


    // Hash the new password
    const hashedPassword = await hashPassword(newPassword);

    // Update the user's password
    const updatedUser = await prisma.user.update({
      where: { user_id: targetUser.user_id },
      data: {
        passwordHash: hashedPassword,
      },
      select: {
        user_id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        passwordHash: true,
        role: true,
        updatedAt: true,
      },
    });

    return ApiSuccess(
      res,
      {
        user: updatedUser,
        message: "User password has been updated successfully",
      },
      "Password changed successfully",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error(`Change password error: ${error.message}`);
    return ApiError(
      res,
      "Failed to change user password, please try again later.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = adminChangePassword;
