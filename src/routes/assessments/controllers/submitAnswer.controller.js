// controllers/answers/submitAnswer.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Req body:
 * - questionId
 * - optionId
 *
 * Auth:
 * - req.user.user_id must exist
 */
const submitAnswer = async (req, res) => {
  try {
    const userId = req.user?.user_id;
    const { questionId, optionId } = req.body;

    if (!userId) {
      return ApiError(res, "Authentication required", HTTP_400_BAD_REQUEST);
    }
    if (!questionId || !optionId) {
      return ApiError(res, "questionId and optionId are required", HTTP_400_BAD_REQUEST);
    }

    // Get question with assessment info
    const question = await prisma.question.findUnique({
      where: { question_id: questionId },
      include: { assessment: true }
    });
    if (!question) {
      return ApiError(res, "Question not found", HTTP_400_BAD_REQUEST);
    }

    // Restrict to TEST assessments only
    if (question.assessment.type !== "TEST") {
      return ApiError(res, "This endpoint is only available for TEST assessments", HTTP_400_BAD_REQUEST);
    }

    const option = await prisma.option.findUnique({ where: { option_id: optionId } });
    if (!option || option.questionId !== question.question_id) {
      return ApiError(res, "Option not found for the provided question", HTTP_400_BAD_REQUEST);
    }

    const isCorrect = option.isCorrect;

    const answer = await prisma.answer.create({
      data: {
        userId,
        questionId: question.question_id,
        optionId,
        isCorrect,
      },
    });

    // Return immediate feedback for frontend
    return ApiSuccess(res, { answer, isCorrect }, "Answer recorded", HTTP_201_CREATED);
  } catch (err) {
    logger.error("Submit Answer Error:", err);
    return ApiError(res, "Failed to submit answer", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = submitAnswer;
