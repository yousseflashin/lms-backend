const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const comparePassword = require("../../../utils/comparePassword");
const generateToken = require("../../../utils/generateToken");
const logger = require("../../../configs/logger");

const getme = async (req, res) => {
  try {
    const user = req.user; 

    if (!user) {
      return ApiError(res, "User not found.", HTTP_400_BAD_REQUEST);
    }


    return ApiSuccess(
      res,
      {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        studentPhone: user.studentPhone,
        parentPhone: user.parentPhone,
        avatarUrl: user.avatarUrl,
        role: user.role,
      },
      "Login successful.",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error(`Login error: ${error.message}`);
    return ApiError(
      res,
      "Failed to login, please try again later.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = getme;
