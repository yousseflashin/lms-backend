// controllers/assessments/deleteAssessment.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const deleteAssessment = async (req, res) => {
  try {
    const { assessmentId } = req.body;

    if (!assessmentId) {
      return ApiError(res, "assessmentId is required", HTTP_400_BAD_REQUEST);
    }

    // Cleanup relations
    await prisma.answer.deleteMany({
      where: { question: { assessmentId } },
    });
    await prisma.option.deleteMany({
      where: { question: { assessmentId } },
    });
    await prisma.question.deleteMany({ where: { assessmentId } });
    await prisma.assessmentResult.deleteMany({ where: { assessmentId } });

    await prisma.assessment.delete({ where: { assessment_id: assessmentId } });

    return ApiSuccess(res, {}, "Assessment deleted", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Delete Assessment Error:", err);
    return ApiError(res, "Failed to delete assessment", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteAssessment;
