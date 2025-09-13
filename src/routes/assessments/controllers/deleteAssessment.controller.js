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
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("assessmentId is required"));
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

    return res
      .status(HTTP_200_SUCCESS)
      .json(new ApiSuccess("Assessment deleted"));
  } catch (err) {
    logger.error("Delete Assessment Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to delete assessment"));
  }
};

module.exports = deleteAssessment;
