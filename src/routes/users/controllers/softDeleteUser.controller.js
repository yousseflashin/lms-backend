const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Soft delete user (set isActive to false)
 * Admin can filter by multiple fields: user_id, email, studentPhone, username
 */
const softDeleteUser = async (req, res) => {
  try {
    const { user_id, email, studentPhone, username } = req.query;

    // Check if at least one filter is provided
    if (!user_id && !email && !studentPhone && !username) {
      return ApiError(
        res,
        "At least one filter is required: user_id, email, studentPhone, or username",
        HTTP_400_BAD_REQUEST
      );
    }

    // Build filter object
    const filters = {};
    if (user_id) filters.user_id = user_id;
    if (email) filters.email = email;
    if (studentPhone) filters.studentPhone = studentPhone;
    if (username) filters.username = username;

    // Find user with filters
    const user = await prisma.user.findFirst({
      where: filters,
      select: {
        user_id: true,
        email: true,
        firstName: true,
        lastName: true,
        username: true,
        studentPhone: true,
        parentPhone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      return ApiError(
        res,
        "User not found with the provided filters",
        HTTP_404_NOT_FOUND
      );
    }

    // Check if user is already deactivated
    if (!user.isActive) {
      return ApiSuccess(
        res,
        {
          user_id: user.user_id,
          email: user.email,
          username: user.username,
          isActive: user.isActive,
        },
        "User is already deactivated",
        HTTP_200_SUCCESS
      );
    }

    // Prevent admin from deleting themselves
    if (user.user_id === req.user.user_id) {
      return ApiError(
        res,
        "You cannot deactivate your own account",
        HTTP_400_BAD_REQUEST
      );
    }

    // Perform soft delete (set isActive to false)
    const updatedUser = await prisma.user.update({
      where: { user_id: user.user_id },
      data: { isActive: false },
      select: {
        user_id: true,
        email: true,
        firstName: true,
        lastName: true,
        username: true,
        studentPhone: true,
        parentPhone: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    logger.info(
      `Admin ${req.user.user_id} soft deleted user ${updatedUser.user_id} (${updatedUser.email})`
    );

    return ApiSuccess(
      res,
      {
        user: updatedUser,
        message: `User ${updatedUser.firstName} ${updatedUser.lastName} has been deactivated`,
      },
      "User soft deleted successfully",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error(`Soft delete user error: ${error.message}`);
    return ApiError(
      res,
      "Failed to soft delete user",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = softDeleteUser;
