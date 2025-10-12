// controllers/enrollments/markComplete.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const markCompleteController = async (req, res) => {
  try {
    const { enrollmentId } = req.body;

    if (!enrollmentId) {
      return ApiError(res, "enrollmentId is required.", HTTP_400_BAD_REQUEST);
    }

    const enrollment = await prisma.enrollment.update({
      where: { enrollment_id: enrollmentId },
      data: { status: "COMPLETED" },
    });

    return ApiSuccess(res, { enrollment }, "Enrollment marked as COMPLETED.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Mark complete error: ${error.message}`);
    return ApiError(res, "Failed to mark enrollment complete.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = markCompleteController;
