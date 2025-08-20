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

const loginController = async (req, res) => {
  try {
    const { identifier, password } = req.body; 
    // identifier = could be email OR studentPhone

    if (!identifier || !password) {
      return ApiError(res, "Identifier and password are required.", HTTP_400_BAD_REQUEST);
    }

    // Find user by email OR studentPhone
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { studentPhone: identifier },
        ],
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        studentPhone: true,
        parentPhone: true,
        avatarUrl: true,
        role: true,
        passwordHash: true,
      },
    });
  
    if (!user) {
      return ApiError(res, "User not found.", HTTP_400_BAD_REQUEST);
    }

    // Compare passwords
    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return ApiError(res, "Invalid credentials.", HTTP_400_BAD_REQUEST);
    }

    // Generate JWT token
    const token = await generateToken(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      "1d"
    );

    return ApiSuccess(
      res,
      {
        token,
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

module.exports = loginController;
