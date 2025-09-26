// controllers/assessments/startAssessment.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_403_FORBIDDEN,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const {
  checkAssessmentAvailability,
  calculateSessionTimeLimit,
  getTimeRemaining
} = require("../../../utils/assessmentTimeUtils");

/**
 * Start a new assessment session
 * Body: { assessmentId }
 * Auth: req.user.user_id
 * 
 * Returns: assessment details, session info, questions (without correct answers)
 */
const startAssessment = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { assessmentId } = req.body;

    if (!userId) {
      return ApiError(res, "Authentication required", HTTP_400_BAD_REQUEST);
    }
    if (!assessmentId) {
      return ApiError(res, "Assessment ID is required", HTTP_400_BAD_REQUEST);
    }

    // Get assessment with questions and options
    const assessment = await prisma.assessment.findUnique({
      where: { assessment_id: assessmentId },
      include: {
        questions: {
          include: { options: true },
          orderBy: { order: "asc" }
        }
      }
    });

    if (!assessment) {
      return ApiError(res, "Assessment not found", HTTP_400_BAD_REQUEST);
    }

    // Check if assessment is ready (has questions with valid options)
    if (!assessment.isReady) {
      return ApiError(res, "Assessment is not ready - missing questions or correct answers", HTTP_403_FORBIDDEN);
    }

    // Check if assessment is available
    const availability = checkAssessmentAvailability(assessment);
    if (!availability.available) {
      return ApiError(res, availability.reason, HTTP_403_FORBIDDEN);
    }

    // Check for existing active session
    const existingSession = await prisma.userAssessmentSession.findFirst({
      where: {
        userId,
        assessmentId,
        status: 'IN_PROGRESS'
      }
    });

    if (existingSession) {
      return ApiError(res, "You already have an active session for this assessment", HTTP_403_FORBIDDEN);
    }

    // Check if user has already completed this assessment
    const existingResult = await prisma.assessmentResult.findUnique({
      where: {
        userId_assessmentId: { userId, assessmentId }
      }
    });

    if (existingResult) {
      return ApiError(res, "You have already completed this assessment", HTTP_403_FORBIDDEN);
    }

    // Calculate session time limits
    const now = new Date();
    const { timeUpAt, durationMinutes } = calculateSessionTimeLimit(assessment, now);

    // Create new session
    const session = await prisma.userAssessmentSession.create({
      data: {
        userId,
        assessmentId,
        startedAt: now,
        timeUpAt,
        totalDurationMinutes: durationMinutes || 0, // Use 0 for open assessments (unlimited time)
        status: 'IN_PROGRESS'
      }
    });

    // Prepare secure response - hide correct answers during assessment
    const isAdmin = req.user.role === 'ADMIN';

    // Filter assessment data
    const filteredAssessment = {
      assessment_id: assessment.assessment_id,
      title: assessment.title,
      type: assessment.type,
      timeType: assessment.timeType,
      durationMinutes: assessment.durationMinutes,
      createdAt: assessment.createdAt,
      updatedAt: assessment.updatedAt,
      // Add time information for interval-based assessments
      ...((assessment.timeType === 'INTERVAL_ONLY' || assessment.timeType === 'INTERVAL_AND_DURATION') && {
        startTime: assessment.startTime,
        endTime: assessment.endTime
      }),
      // Admin-only fields
      ...(isAdmin && {
        isImmediateFeedback: assessment.isImmediateFeedback,
        solutionVideoUrl: assessment.solutionVideoUrl,
        tabId: assessment.tabId,
        subtabId: assessment.subtabId
      })
    };

    // Filter questions - hide correct answers during assessment
    const filteredQuestions = assessment.questions.map(question => ({
      question_id: question.question_id,
      text: question.text,
      imageUrl: question.imageUrl,
      order: question.order,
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
    }));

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

    const timeRemaining = timeUpAt ? getTimeRemaining(timeUpAt) : null;

    const response = {
      assessment: filteredAssessment,
      questions: filteredQuestions,
      session: filteredSession,
      timeRemaining,
      availability
    };

    return ApiSuccess(
      res,
      response,
      "Assessment session started successfully",
      HTTP_201_CREATED
    );

  } catch (err) {
    logger.error("Start Assessment Error:", err);
    return ApiError(res, "Failed to start assessment", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = startAssessment;