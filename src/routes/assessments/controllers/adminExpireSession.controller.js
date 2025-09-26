// controllers/assessments/adminExpireSession.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_403_FORBIDDEN,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const { forceExpireSession } = require("../../../utils/assessmentAutoMarking");
const logger = require("../../../configs/logger");

/**
 * Admin endpoint to manually expire an assessment session
 * Body: { sessionId }
 * Auth: req.user.role must be ADMIN
 * 
 * Returns: expired session details
 */
const adminExpireSession = async (req, res) => {
  try {
    // Check admin authorization
    if (req.user.role !== 'ADMIN') {
      return ApiError(res, "Admin access required", HTTP_403_FORBIDDEN);
    }

    const { sessionId } = req.body;

    if (!sessionId) {
      return ApiError(res, "Session ID is required", HTTP_400_BAD_REQUEST);
    }

    const result = await forceExpireSession(sessionId);

    return ApiSuccess(res, result, "Session expired successfully", HTTP_200_SUCCESS);

  } catch (err) {
    logger.error("Admin Expire Session Error:", err);
    return ApiError(res, err.message || "Failed to expire session", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = adminExpireSession;