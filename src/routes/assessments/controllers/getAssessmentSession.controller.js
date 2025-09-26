// controllers/assessments/getAssessmentSession.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { checkSessionValidity, getTimeRemaining } = require("../../../utils/assessmentTimeUtils");

/**
 * Get current assessment session with progress
 * Query: assessmentId
 * Auth: req.user.user_id
 * 
 * Returns: assessment, session, current answers, time remaining
 */
const getAssessmentSession = async (req, res) => {
  try {
    const userId = req.user?.user_id;
    const { assessmentId } = req.query;

    if (!userId) {
      return ApiError(res, "Authentication required", HTTP_400_BAD_REQUEST);
    }
    if (!assessmentId) {
      return ApiError(res, "Assessment ID is required", HTTP_400_BAD_REQUEST);
    }

    // Get active session with assessment and current answers
    const session = await prisma.userAssessmentSession.findFirst({
      where: {
        userId,
        assessmentId,
        status: 'IN_PROGRESS'
      },
      include: {
        assessment: {
          include: {
            questions: {
              include: { options: true },
              orderBy: { order: "asc" }
            }
          }
        },
        answers: {
          include: {
            option: true,
            question: true
          }
        }
      }
    });

    if (!session) {
      return ApiError(res, "No active session found for this assessment", HTTP_404_NOT_FOUND);
    }

    // Check session validity
    const sessionValidity = checkSessionValidity(session);
    if (!sessionValidity.valid) {
      // Auto-expire the session
      await prisma.userAssessmentSession.update({
        where: { session_id: session.session_id },
        data: { status: 'EXPIRED' }
      });

      return ApiError(res, sessionValidity.reason, HTTP_400_BAD_REQUEST);
    }

    // Prepare secure response - hide correct answers during assessment
    const isAdmin = req.user.role === 'ADMIN';

    // Create a map of user answers for quick lookup
    const answersMap = new Map();
    session.answers.forEach(answer => {
      answersMap.set(answer.questionId, answer);
    });

    // Filter assessment data
    const filteredAssessment = {
      assessment_id: session.assessment.assessment_id,
      title: session.assessment.title,
      type: session.assessment.type,
      timeType: session.assessment.timeType,
      durationMinutes: session.assessment.durationMinutes,
      createdAt: session.assessment.createdAt,
      updatedAt: session.assessment.updatedAt,
      // Add time information for interval type assessments
      ...(session.assessment.timeType === 'INTERVAL' && {
        startTime: session.assessment.startTime,
        endTime: session.assessment.endTime
      }),
      // Admin-only fields
      ...(isAdmin && {
        isImmediateFeedback: session.assessment.isImmediateFeedback,
        solutionVideoUrl: session.assessment.solutionVideoUrl,
        tabId: session.assessment.tabId,
        subtabId: session.assessment.subtabId
      })
    };

    // Filter questions - include user answers but hide correct answers
    const filteredQuestions = session.assessment.questions.map(question => {
      const userAnswer = answersMap.get(question.question_id);
      
      return {
        question_id: question.question_id,
        text: question.text,
        imageUrl: question.imageUrl,
        order: question.order,
        // Add user's answer if available
        ...(userAnswer && {
          userAnswer: {
            answer_id: userAnswer.answer_id,
            optionId: userAnswer.optionId,
            createdAt: userAnswer.createdAt
            // Don't show if answer is correct during assessment
          }
        }),
        // Admin-only fields
        ...(isAdmin && {
          scoreValue: question.scoreValue,
          assessmentId: question.assessmentId
        }),
        options: question.options.map(option => ({
          option_id: option.option_id,
          text: option.text,
          imageUrl: option.imageUrl,
          // Hide correct answers during assessment (only show to admin)
          ...(isAdmin && { isCorrect: option.isCorrect }),
          // Admin-only fields
          ...(isAdmin && {
            questionId: option.questionId,
            createdAt: option.createdAt
          })
        }))
      };
    });

    // Filter session data
    const filteredSession = {
      session_id: session.session_id,
      startedAt: session.startedAt,
      status: session.status,
      totalDurationMinutes: session.totalDurationMinutes,
      ...(session.timeUpAt && { timeUpAt: session.timeUpAt }),
      ...(session.submittedAt && { submittedAt: session.submittedAt }),
      // Admin-only fields
      ...(isAdmin && {
        userId: session.userId,
        assessmentId: session.assessmentId,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt
      })
    };

    const timeRemaining = session.timeUpAt ? getTimeRemaining(session.timeUpAt) : null;

    const response = {
      assessment: filteredAssessment,
      questions: filteredQuestions,
      session: filteredSession,
      timeRemaining
    };

    // Add progress information
    response.progress = {
      answeredQuestions: session.answers.length,
      totalQuestions: session.assessment.questions.length,
      percentage: Math.round((session.answers.length / session.assessment.questions.length) * 100)
    };

    return ApiSuccess(res, response, "Assessment session retrieved successfully", HTTP_200_SUCCESS);

  } catch (err) {
    logger.error("Get Assessment Session Error:", err);
    return ApiError(res, "Failed to get assessment session", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getAssessmentSession;