// controllers/assessments/completeAssessment.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Marks assessment as completed for a user: calculates score and upserts AssessmentResult
 * Req body:
 * - assessmentId
 *
 * Auth:
 * - req.user.user_id
 */
const completeAssessment = async (req, res) => {
  try {
    const userId = req.user?.user_id;
    const { assessmentId } = req.body;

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

    // load assessment questions
    const questions = await prisma.question.findMany({
      where: { assessmentId },
      include: { options: true },
    });

    if (!questions.length) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("No questions found for this assessment"));
    }

    const questionIds = questions.map((q) => q.question_id);

    // load user's answers for these questions
    const userAnswers = await prisma.answer.findMany({
      where: {
        userId,
        questionId: { in: questionIds },
      },
    });

    // map answers by questionId
    const answersMap = new Map();
    userAnswers.forEach((a) => answersMap.set(a.questionId, a));

    // compute scores
    let maxScore = 0;
    let scoreObtained = 0;

    for (const q of questions) {
      maxScore += q.scoreValue || 1;
      const userAns = answersMap.get(q.question_id);
      if (userAns) {
        if (userAns.isCorrect) {
          scoreObtained += q.scoreValue || 1;
        }
      }
    }

    // upsert AssessmentResult (unique constraint on [userId, assessmentId])
    const existing = await prisma.assessmentResult.findUnique({
      where: {
        userId_assessmentId: { userId, assessmentId },
      },
    });

    let result;
    if (existing) {
      result = await prisma.assessmentResult.update({
        where: { AssessmentResult_id: existing.AssessmentResult_id },
        data: { scoreObtained, maxScore, completedAt: new Date() },
      });
    } else {
      result = await prisma.assessmentResult.create({
        data: {
          userId,
          assessmentId,
          scoreObtained,
          maxScore,
          completedAt: new Date(),
        },
      });
    }

    return res
      .status(HTTP_200_SUCCESS)
      .json(new ApiSuccess("Assessment completed", { result, scoreObtained, maxScore }));
  } catch (err) {
    logger.error("Complete Assessment Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to complete assessment"));
  }
};

module.exports = completeAssessment;
