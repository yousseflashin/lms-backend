const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const generateToken = require("../../../utils/generateToken");
const logger = require("../../../configs/logger");
const comparePassword = require("../../../utils/comparePassword");

const loginController = async (req, res) => {
  try {
    const { identifier, password } = req.body;
    // identifier = could be email OR student_phone

    if (!identifier || !password) {
      return ApiError(res, "Identifier and password are required.", HTTP_400_BAD_REQUEST);
    }

    // Find user by email OR student_phone
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: identifier },
          { studentPhone: identifier },
        ],
      },
      select: {
        user_id: true,
        email: true,
        username: true,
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

    // Compare passwords using bcrypt
    const isPasswordValid = await comparePassword(password, user.passwordHash);
    if (!isPasswordValid) {
      return ApiError(res, "Invalid credentials.", HTTP_400_BAD_REQUEST);
    }

    // Generate JWT token
    const token = await generateToken(
      { user_id: user.user_id, role: user.role },
      process.env.JWT_SECRET,
      "1d"
    );

    return ApiSuccess(
      res,
      {
        token,
        user_id: user.user_id,
        email: user.email,
        first_name: user.firstName,
        last_name: user.lastName,
        student_phone: user.studentPhone,
        parent_phone: user.parentPhone,
        avatar_url: user.avatarUrl,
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
