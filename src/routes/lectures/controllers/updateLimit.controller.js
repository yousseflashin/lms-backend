// controllers/enrollments/updateLimit.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const updateLimitController = async (req, res) => {
  try {
    const { enrollmentId, newLimitInDays, applyToAll } = req.body;

    if (!newLimitInDays || newLimitInDays <= 0) {
      return ApiError(res, "A valid newLimitInDays is required.", HTTP_400_BAD_REQUEST);
    }

    let updated;
    if (applyToAll) {
      updated = await prisma.enrollment.updateMany({
        data: {
          limitInDays: newLimitInDays,
          grantedAt: new Date(),
          expiresAt: new Date(Date.now() + newLimitInDays * 24 * 60 * 60 * 1000),
        },
      });
    } else {
      if (!enrollmentId) {
        return ApiError(res, "enrollmentId is required if not applyToAll.", HTTP_400_BAD_REQUEST);
      }

      updated = await prisma.enrollment.update({
        where: { enrollment_id: enrollmentId },
        data: {
          limitInDays: newLimitInDays,
          grantedAt: new Date(),
          expiresAt: new Date(Date.now() + newLimitInDays * 24 * 60 * 60 * 1000),
        },
      });
    }

    return ApiSuccess(res, { updated }, "Enrollment limit updated.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Update limit error: ${error.message}`);
    return ApiError(res, "Failed to update enrollment limit.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateLimitController;
