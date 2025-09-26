// controllers/assessments/updateAssessment.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { validateImmediateFeedback, updateAssessmentReadiness } = require("../../../utils/assessmentValidation");

/**
 * Update assessment - handle time settings and basic info
 * Params: { assessmentId: string }
 * Body: {
 *   title?: string,
 *   type?: "TEST" | "EXAM" | "QUIZ",
 *   timeType?: "OPEN" | "INTERVAL_ONLY" | "DURATION_ONLY" | "INTERVAL_AND_DURATION",
 *   startTime?: string,
 *   endTime?: string,
 *   durationMinutes?: number,
 *   isImmediateFeedback?: boolean,
 *   solutionVideoUrl?: string
 * }
 */
const updateAssessment = async (req, res) => {
  try {
    const {
      title,
      type,
      isImmediateFeedback,
      solutionVideoUrl,
      timeType,
      startTime,
      endTime,
      durationMinutes
    } = req.body;

    // Get assessmentId from URL params only
    const { assessmentId } = req.params;

    if (!assessmentId) {
      return ApiError(res, "assessmentId is required in URL path", HTTP_400_BAD_REQUEST);
    }

    // ====================== Validation ======================

    // Validate assessment exists
    const existingAssessment = await prisma.assessment.findUnique({
      where: { assessment_id: assessmentId },
      include: { questions: true }
    });

    if (!existingAssessment) {
      return ApiError(res, "Assessment not found", HTTP_400_BAD_REQUEST);
    }

    // Validate type enum if provided
    if (type) {
      const validTypes = ["TEST", "EXAM", "QUIZ"];
      if (!validTypes.includes(type)) {
        return ApiError(res, "Type must be one of: TEST, EXAM, QUIZ", HTTP_400_BAD_REQUEST);
      }
    }

    // Validate timeType and time settings if provided
    if (timeType) {
      const validTimeTypes = ["OPEN", "INTERVAL_ONLY", "DURATION_ONLY", "INTERVAL_AND_DURATION"];
      if (!validTimeTypes.includes(timeType)) {
        return ApiError(res, "TimeType must be one of: OPEN, INTERVAL_ONLY, DURATION_ONLY, INTERVAL_AND_DURATION", HTTP_400_BAD_REQUEST);
      }

      // Time validation function
      const validateTimeSettings = (timeType, startTime, endTime, durationMinutes) => {
        switch (timeType) {
          case "OPEN":
            if (startTime || endTime || durationMinutes) {
              return "OPEN assessments should not have time constraints";
            }
            break;

          case "INTERVAL_ONLY":
            if (!startTime || !endTime) {
              return "INTERVAL_ONLY requires both startTime and endTime";
            }
            if (durationMinutes) {
              return "INTERVAL_ONLY should not specify durationMinutes";
            }
            if (new Date(startTime) >= new Date(endTime)) {
              return "startTime must be before endTime";
            }
            break;

          case "DURATION_ONLY":
            if (!durationMinutes || durationMinutes <= 0) {
              return "DURATION_ONLY requires a positive durationMinutes";
            }
            if (startTime || endTime) {
              return "DURATION_ONLY should not specify start/end times";
            }
            break;

          case "INTERVAL_AND_DURATION":
            if (!startTime || !endTime || !durationMinutes || durationMinutes <= 0) {
              return "INTERVAL_AND_DURATION requires startTime, endTime, and positive durationMinutes";
            }
            if (new Date(startTime) >= new Date(endTime)) {
              return "startTime must be before endTime";
            }
            break;

          default:
            return `Invalid timeType: ${timeType}`;
        }
        return null;
      };

      const timeValidationError = validateTimeSettings(timeType, startTime, endTime, durationMinutes);
      if (timeValidationError) {
        return ApiError(res, timeValidationError, HTTP_400_BAD_REQUEST);
      }
    }

    // ====================== Validate Immediate Feedback ======================

    let finalImmediateFeedback = isImmediateFeedback;
    const finalType = type || existingAssessment.type;

    if (isImmediateFeedback !== undefined) {
      const feedbackValidation = validateImmediateFeedback(finalType, isImmediateFeedback);

      if (!feedbackValidation.isValid) {
        logger.warn(`Assessment ${assessmentId} immediate feedback corrected: ${feedbackValidation.message}`);
        finalImmediateFeedback = feedbackValidation.correctedValue;
      }
    }

    // ====================== Update Assessment ======================

    // Prepare update data
    const updateData = {};

    // Basic fields
    if (title !== undefined) updateData.title = title;
    if (type !== undefined) updateData.type = type;
    if (finalImmediateFeedback !== undefined) updateData.isImmediateFeedback = finalImmediateFeedback;
    if (solutionVideoUrl !== undefined) updateData.solutionVideoUrl = solutionVideoUrl;

    // Time settings
    if (timeType !== undefined) {
      updateData.timeType = timeType;

      // Clear or set time fields based on timeType
      if (timeType === "OPEN") {
        updateData.startTime = null;
        updateData.endTime = null;
        updateData.durationMinutes = null;
      } else if (timeType === "INTERVAL_ONLY") {
        updateData.startTime = new Date(startTime);
        updateData.endTime = new Date(endTime);
        updateData.durationMinutes = null;
      } else if (timeType === "DURATION_ONLY") {
        updateData.startTime = null;
        updateData.endTime = null;
        updateData.durationMinutes = durationMinutes;
      } else if (timeType === "INTERVAL_AND_DURATION") {
        updateData.startTime = new Date(startTime);
        updateData.endTime = new Date(endTime);
        updateData.durationMinutes = durationMinutes;
      }
    }

    // Update the assessment
    const result = await prisma.assessment.update({
      where: { assessment_id: assessmentId },
      data: updateData,
    });

    logger.info(`Assessment updated: ${assessmentId}`);

    // Update readiness status if questions exist (async, don't wait)
    if (existingAssessment.questions.length > 0) {
      updateAssessmentReadiness(assessmentId).catch(err =>
        logger.error('Failed to update assessment readiness after update:', err)
      );
    }

    return ApiSuccess(res, result, "Assessment updated successfully", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Update Assessment Error:", err);
    return ApiError(res, "Failed to update assessment", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateAssessment;
