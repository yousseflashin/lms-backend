// controllers/assessments/getAssessmentResults.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_403_FORBIDDEN,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Get assessment results with role-based access control
 *
 * Query Parameters:
 * - assessmentId (optional): Specific assessment ID
 *
 * Access Rules:
 * - ADMIN: Can see all results, with or without assessmentId
 * - STUDENT: Can only see their own results
 *   - If assessmentId provided: Only that assessment result
 *   - If no assessmentId: All their assessment results
 *
 * Auth: req.user.user_id, req.user.role
 */
const getAssessmentResults = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const userRole = req.user.role;
    const { assessmentId } = req.query;

    // Build base query conditions
    let whereCondition = {};

    if (userRole === "STUDENT") {
      // Students can only see their own results
      whereCondition.userId = userId;
    }

    if (assessmentId) {
      whereCondition.assessmentId = assessmentId;
    }

    // Fetch results with related data
    const results = await prisma.assessmentResult.findMany({
      where: whereCondition,
      include: {
        user: {
          select: {
            user_id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
        assessment: {
          select: {
            assessment_id: true,
            title: true,
            type: true,
            timeType: true,
            durationMinutes: true,
            isImmediateFeedback: true,
            solutionVideoUrl: true,
          },
        },
        session: {
          select: {
            session_id: true,
            startedAt: true,
            submittedAt: true,
            timeUpAt: true,
            status: true,
            totalDurationMinutes: true,
          },
        },
      },
      orderBy: [
        {
          session: {
            submittedAt: "desc",
          },
        },
        {
          scoreObtained: "desc",
        },
      ],
    });

    // If specific assessment requested, include detailed answers
    let detailedResults = results;

    if (assessmentId && results.length > 0) {
      detailedResults = await Promise.all(
        results.map(async (result) => {
          // Get answers linked to the same session
          const answers = await prisma.answer.findMany({
            where: { sessionId: result.sessionId },
            include: {
              question: {
                select: {
                  question_id: true,
                  text: true,
                  imageUrl: true,
                  order: true,
                  scoreValue: true,
                },
              },
              option: {
                select: {
                  option_id: true,
                  text: true,
                  imageUrl: true,
                  isCorrect: true,
                },
              },
            },
            orderBy: {
              question: { order: "asc" },
            },
          });

          // Get correct answers (only for ADMIN or immediate feedback assessments)
          let correctAnswers = null;
          if (userRole === "ADMIN" || result.assessment.isImmediateFeedback) {
            correctAnswers = await prisma.option.findMany({
              where: {
                question: { assessmentId },
                isCorrect: true,
              },
              include: {
                question: {
                  select: {
                    question_id: true,
                    text: true,
                    order: true,
                  },
                },
              },
            });
          }

          return {
            ...result,
            answers,
            correctAnswers,
          };
        })
      );
    }

    // Prepare response summary
    const responseData = {
      results: detailedResults,
      summary: {
        totalResults: results.length,
        ...(userRole === "ADMIN" && {
          avgScore:
            results.length > 0
              ? Number(
                (
                  results.reduce(
                    (sum, r) => sum + (r.scoreObtained / r.maxScore) * 100,
                    0
                  ) / results.length
                ).toFixed(2)
              )
              : 0,
          passCount: results.filter(
            (r) => (r.scoreObtained / r.maxScore) * 100 >= 60
          ).length,
          failCount: results.filter(
            (r) => (r.scoreObtained / r.maxScore) * 100 < 60
          ).length,
        }),
      },
      filters: {
        assessmentId: assessmentId || null,
        userRole,
        userId: userRole === "STUDENT" ? userId : null,
      },
    };

    return ApiSuccess(
      res,
      responseData,
      "Assessment results retrieved successfully",
      HTTP_200_SUCCESS
    );
  } catch (err) {
    logger.error("Get Assessment Results Error:", err);
    return ApiError(
      res,
      "Failed to retrieve assessment results",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = getAssessmentResults;
