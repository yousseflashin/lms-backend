// controllers/assessments/updateAssessment.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const updateAssessment = async (req, res) => {
  try {
    const { assessmentId, title, type, isImmediateFeedback } = req.body;

    if (!assessmentId) {
      return ApiError(res, "assessmentId is required", HTTP_400_BAD_REQUEST);
    }

    const updated = await prisma.assessment.update({
      where: { assessment_id: assessmentId },
      data: { title, type, isImmediateFeedback },
    });

    return ApiSuccess(res, updated, "Assessment updated", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Update Assessment Error:", err);
    return ApiError(res, "Failed to update assessment", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateAssessment;
