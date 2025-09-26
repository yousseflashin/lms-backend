// controllers/options/setCorrectOption.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { updateAssessmentReadiness } = require("../../../utils/assessmentValidation");

/**
 * Set a specific option as correct (and make all others false)
 * Body: {
 *   optionId: string,
 *   questionId: string
 * }
 */
const setCorrectOption = async (req, res) => {
  try {
    const { optionId, questionId } = req.body;

    if (!optionId || !questionId) {
      return ApiError(res, "optionId and questionId are required", HTTP_400_BAD_REQUEST);
    }

    // Verify the option belongs to the question
    const option = await prisma.option.findUnique({
      where: { option_id: optionId },
      include: { question: true }
    });

    if (!option) {
      return ApiError(res, "Option not found", HTTP_400_BAD_REQUEST);
    }

    if (option.questionId !== questionId) {
      return ApiError(res, "Option does not belong to this question", HTTP_400_BAD_REQUEST);
    }

    // Use transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      // First, set all options for this question to false
      await tx.option.updateMany({
        where: { questionId: questionId },
        data: { isCorrect: false }
      });

      // Then set the specific option to true
      const updatedOption = await tx.option.update({
        where: { option_id: optionId },
        data: { isCorrect: true }
      });

      // Return the question with all updated options
      return await tx.question.findUnique({
        where: { question_id: questionId },
        include: { options: true }
      });
    });

    logger.info(`Option ${optionId} set as correct for question ${questionId}`);

    // Update assessment readiness status (async, don't wait)
    updateAssessmentReadiness(option.question.assessmentId).catch(err =>
      logger.error('Failed to update assessment readiness:', err)
    );

    return ApiSuccess(
      res,
      result,
      "Option set as correct successfully",
      HTTP_200_SUCCESS
    );

  } catch (err) {
    logger.error("Set Correct Option Error:", err);
    return ApiError(res, "Failed to set correct option", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = setCorrectOption;