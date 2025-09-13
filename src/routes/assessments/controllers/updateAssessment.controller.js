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
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("assessmentId is required"));
    }

    const updated = await prisma.assessment.update({
      where: { assessment_id: assessmentId },
      data: { title, type, isImmediateFeedback },
    });

    return res
      .status(HTTP_200_SUCCESS)
      .json(new ApiSuccess("Assessment updated", updated));
  } catch (err) {
    logger.error("Update Assessment Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to update assessment"));
  }
};

module.exports = updateAssessment;
