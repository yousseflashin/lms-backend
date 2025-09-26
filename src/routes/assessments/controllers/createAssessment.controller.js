// controllers/assessments/createAssessment.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Create empty assessment - minimal setup
 * Body: {
 *   title: string,
 *   tabId?: string,      // Either tabId or subtabId is required
 *   subtabId?: string,   // Either tabId or subtabId is required
 *   type: "TEST" | "EXAM" | "QUIZ"
 * }
 * 
 * Returns assessment with assessment_id for question creation
 */
const createAssessment = async (req, res) => {
  try {
    const {
      title,
      tabId,
      subtabId,
      type
    } = req.body;

    // ====================== Validation ======================

    // Basic validation
    if (!title || !type) {
      return ApiError(res, "Title and type are required", HTTP_400_BAD_REQUEST);
    }

    if (!tabId && !subtabId) {
      return ApiError(res, "Either tabId or subtabId is required", HTTP_400_BAD_REQUEST);
    }

    if (tabId && subtabId) {
      return ApiError(res, "Provide either tabId OR subtabId, not both", HTTP_400_BAD_REQUEST);
    }

    // Validate type enum
    const validTypes = ["TEST", "EXAM", "QUIZ"];
    if (!validTypes.includes(type)) {
      return ApiError(res, "Type must be one of: TEST, EXAM, QUIZ", HTTP_400_BAD_REQUEST);
    }



    // Verify tab or subtab exists
    if (tabId) {
      const tab = await prisma.tab.findUnique({
        where: { tab_id: tabId }
      });
      if (!tab) {
        return ApiError(res, "Tab not found", HTTP_400_BAD_REQUEST);
      }
    }

    if (subtabId) {
      const subtab = await prisma.subtab.findUnique({
        where: { subtab_id: subtabId }
      });
      if (!subtab) {
        return ApiError(res, "Subtab not found", HTTP_400_BAD_REQUEST);
      }
    }

    // ====================== Create Assessment ======================

    const assessmentData = {
      title,
      type
    };

    // Add tabId or subtabId
    if (tabId) {
      assessmentData.tabId = tabId;
    }
    if (subtabId) {
      assessmentData.subtabId = subtabId;
    }

    const assessment = await prisma.assessment.create({
      data: assessmentData
    });

    logger.info(`Empty assessment created: ${assessment.assessment_id}`);

    return ApiSuccess(
      res,
      { assessment_id: assessment.assessment_id, title: assessment.title, type: assessment.type },
      "Empty assessment created. Use the assessment_id to add questions.",
      HTTP_201_CREATED
    );

  } catch (err) {
    logger.error("Create Assessment Error:", err);
    return ApiError(res, "Failed to create assessment", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = createAssessment;