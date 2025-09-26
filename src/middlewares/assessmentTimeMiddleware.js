// middlewares/assessmentTimeMiddleware.js
const { ApiError } = require("../utils/apiResponse");
const { HTTP_400_BAD_REQUEST, HTTP_403_FORBIDDEN } = require("../utils/statusCodes");
const { checkAssessmentAvailability, checkSessionValidity } = require("../utils/assessmentTimeUtils");
const prisma = require("../configs/prismaClient");
const logger = require("../configs/logger");

/**
 * Middleware to check if assessment is available for access
 */
const checkAssessmentAccess = async (req, res, next) => {
  try {
    const { assessmentId } = req.body || req.query || req.params;

    if (!assessmentId) {
      return ApiError(res, "Assessment ID is required", HTTP_400_BAD_REQUEST);
    }

    const assessment = await prisma.assessment.findUnique({
      where: { assessment_id: assessmentId }
    });

    if (!assessment) {
      return ApiError(res, "Assessment not found", HTTP_400_BAD_REQUEST);
    }

    const availability = checkAssessmentAvailability(assessment);

    if (!availability.available) {
      return ApiError(res, availability.reason, HTTP_403_FORBIDDEN);
    }

    // Attach assessment and availability info to request
    req.assessment = assessment;
    req.assessmentAvailability = availability;

    next();
  } catch (error) {
    logger.error("Assessment access check error:", error);
    return ApiError(res, "Failed to check assessment availability", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

/**
 * Middleware to check if user has valid active session for assessment
 */
const checkActiveSession = async (req, res, next) => {
  try {
    const userId = req.user?.user_id;
    const { assessmentId } = req.body || req.query || req.params;

    if (!userId || !assessmentId) {
      return ApiError(res, "User ID and Assessment ID are required", HTTP_400_BAD_REQUEST);
    }

    const activeSession = await prisma.userAssessmentSession.findFirst({
      where: {
        userId,
        assessmentId,
        status: 'IN_PROGRESS'
      },
      include: {
        assessment: true
      }
    });

    if (!activeSession) {
      return ApiError(res, "No active session found for this assessment", HTTP_403_FORBIDDEN);
    }

    const sessionValidity = checkSessionValidity(activeSession);

    if (!sessionValidity.valid) {
      // Auto-expire the session if it's no longer valid
      await prisma.userAssessmentSession.update({
        where: { session_id: activeSession.session_id },
        data: { status: 'EXPIRED' }
      });

      return ApiError(res, sessionValidity.reason, HTTP_403_FORBIDDEN);
    }

    // Attach session info to request
    req.assessmentSession = activeSession;
    req.sessionValidity = sessionValidity;

    next();
  } catch (error) {
    logger.error("Active session check error:", error);
    return ApiError(res, "Failed to check session validity", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

/**
 * Middleware to prevent multiple active sessions for same user/assessment
 */
const preventMultipleSessions = async (req, res, next) => {
  try {
    const userId = req.user?.user_id;
    const { assessmentId } = req.body || req.query || req.params;

    if (!userId || !assessmentId) {
      return ApiError(res, "User ID and Assessment ID are required", HTTP_400_BAD_REQUEST);
    }

    const existingSession = await prisma.userAssessmentSession.findFirst({
      where: {
        userId,
        assessmentId,
        status: 'IN_PROGRESS'
      }
    });

    if (existingSession) {
      const sessionValidity = checkSessionValidity(existingSession);

      if (sessionValidity.valid) {
        return ApiError(res, "You already have an active session for this assessment", HTTP_403_FORBIDDEN);
      } else {
        // Auto-expire invalid session
        await prisma.userAssessmentSession.update({
          where: { session_id: existingSession.session_id },
          data: { status: 'EXPIRED' }
        });
      }
    }

    next();
  } catch (error) {
    logger.error("Multiple session prevention error:", error);
    return ApiError(res, "Failed to check existing sessions", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  checkAssessmentAccess,
  checkActiveSession,
  preventMultipleSessions
};