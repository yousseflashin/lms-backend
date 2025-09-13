const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_403_FORBIDDEN,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const changeUserRoleController = async (req, res) => {
  try {
    const { userId, role } = req.body;

    // Validate inputs
    if (!userId || !role) {
      return ApiError(res, "User ID and new role are required.", HTTP_400_BAD_REQUEST);
    }

    // Check if user exists
    const user = await prisma.user.findUnique({ where: { user_id: userId } });
    if (!user) {
      return ApiError(res, "User not found.", HTTP_400_BAD_REQUEST);
    }

    // Update role
    const updatedUser = await prisma.user.update({
      where: { user_id: userId },
      data: { role: role },
      select: {
        user_id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });

    return ApiSuccess(
      res,
      updatedUser,
      `Role updated to ${role} successfully.`,
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error(`Change role error: ${error.message}`);
    return ApiError(
      res,
      "Failed to update role, please try again later.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = changeUserRoleController;
