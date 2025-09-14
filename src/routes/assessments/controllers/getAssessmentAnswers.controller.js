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
      return ApiError(res, "Authentication required", HTTP_400_BAD_REQUEST);
    }
    if (!assessmentId) {
      return ApiError(res, "assessmentId is required", HTTP_400_BAD_REQUEST);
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

    return ApiSuccess(res, payload, "Assessment answers retrieved", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Get Assessment Answers Error:", err);
    return ApiError(res, "Failed to get assessment answers", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getAssessmentAnswers;
