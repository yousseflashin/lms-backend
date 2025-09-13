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
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Authentication required"));
    }
    if (!questionId || !optionId) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("questionId and optionId are required"));
    }

    const question = await prisma.question.findUnique({ where: { question_id: questionId } });
    if (!question) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Question not found"));
    }

    const option = await prisma.option.findUnique({ where: { option_id: optionId } });
    if (!option || option.questionId !== question.question_id) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Option not found for the provided question"));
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
    return res
      .status(HTTP_201_CREATED)
      .json(new ApiSuccess("Answer recorded", { answer, isCorrect }));
  } catch (err) {
    logger.error("Submit Answer Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to submit answer"));
  }
};

module.exports = submitAnswer;
