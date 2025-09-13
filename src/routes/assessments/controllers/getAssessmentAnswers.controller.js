// controllers/assessments/getAssessmentAnswers.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Query params or body:
 * - assessmentId
 *
 * Auth:
 * - req.user.user_id
 *
 * Returns: [{ question, options, userAnswer, correctOption }]
 */
const getAssessmentAnswers = async (req, res) => {
  try {
    const userId = req.user?.user_id;
    const assessmentId = req.query.assessmentId || req.body.assessmentId;

    if (!userId) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Authentication required"));
    }
    if (!assessmentId) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("assessmentId is required"));
    }

    const questions = await prisma.question.findMany({
      where: { assessmentId },
      include: { options: true },
      orderBy: { order: "asc" },
    });

    const questionIds = questions.map((q) => q.question_id);
    const userAnswers = await prisma.answer.findMany({
      where: { userId, questionId: { in: questionIds } },
    });

    const answersMap = new Map();
    userAnswers.forEach((a) => answersMap.set(a.questionId, a));

    const payload = questions.map((q) => {
      const userAnswer = answersMap.get(q.question_id) || null;
      const correctOption = q.options.find((o) => o.isCorrect) || null;
      return {
        question: q,
        options: q.options,
        userAnswer,
        correctOption,
      };
    });

    return res
      .status(HTTP_200_SUCCESS)
      .json(new ApiSuccess("Assessment answers retrieved", payload));
  } catch (err) {
    logger.error("Get Assessment Answers Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to get assessment answers"));
  }
};

module.exports = getAssessmentAnswers;
