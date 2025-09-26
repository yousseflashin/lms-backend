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
      return ApiError(res, "Authentication required", HTTP_400_BAD_REQUEST);
    }
    if (!assessmentId) {
      return ApiError(res, "assessmentId is required", HTTP_400_BAD_REQUEST);
    }

    // Check if assessment is TEST type
    const assessment = await prisma.assessment.findUnique({ where: { assessment_id: assessmentId } });
    if (!assessment) {
      return ApiError(res, "Assessment not found", HTTP_400_BAD_REQUEST);
    }
    if (assessment.type !== "TEST") {
      return ApiError(res, "This endpoint is only available for TEST assessments", HTTP_400_BAD_REQUEST);
    }

    // load assessment questions
    const questions = await prisma.question.findMany({
      where: { assessmentId },
      include: { options: true },
    });

    if (!questions.length) {
      return ApiError(res, "No questions found for this assessment", HTTP_400_BAD_REQUEST);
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

    return ApiSuccess(res, { result, scoreObtained, maxScore }, "Assessment completed", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Complete Assessment Error:", err);
    return ApiError(res, "Failed to complete assessment", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = completeAssessment;
