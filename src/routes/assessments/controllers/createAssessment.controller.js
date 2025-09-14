// controllers/assessments/createAssessment.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Creates:
 * - TEST (requires subtabId) -> sets isImmediateFeedback = true
 * - EXAM / QUIZ (attach to CONTENT subtab of the EXAM/QUIZ tab)
 *
 * expected req.body:
 * - type: "TEST" | "EXAM" | "QUIZ"
 * - title
 * - subtabId (required for TEST)
 * - tabId (required for EXAM/QUIZ)
 */
const createAssessment = async (req, res) => {
  try {
    const { type, title, subtabId, tabId } = req.body;

    if (!type || !title) {
      return ApiError(res, "type and title are required", HTTP_400_BAD_REQUEST);
    }

    if (!["TEST", "EXAM", "QUIZ"].includes(type)) {
      return ApiError(res, "Invalid assessment type", HTTP_400_BAD_REQUEST);
    }

    // === TEST ===
    if (type === "TEST") {
      if (!subtabId) {
        return ApiError(res, "subtabId is required for TEST", HTTP_400_BAD_REQUEST);
      }

      const subtab = await prisma.subtab.findUnique({
        where: { subtab_id: subtabId },
      });

      if (!subtab) {
        return ApiError(res, "Subtab not found", HTTP_404_NOT_FOUND);
      }

      const assessment = await prisma.assessment.create({
        data: {
          subtabId,
          title,
          type,
          isImmediateFeedback: true,
        },
      });

      return ApiSuccess(res, assessment, "Test yourself created", HTTP_201_CREATED);
    }

    // === EXAM / QUIZ ===
    if (["EXAM", "QUIZ"].includes(type)) {
      if (!tabId) {
        return ApiError(res, "tabId is required for EXAM/QUIZ", HTTP_400_BAD_REQUEST);
      }

      const parentTab = await prisma.tab.findUnique({
        where: { tab_id: tabId },
        include: { subtabs: true },
      });

      if (!parentTab || parentTab.type !== type) {
        return ApiError(
          res,
          `Parent tab must exist and be of type ${type}`,
          HTTP_400_BAD_REQUEST
        );
      }

      const contentSubtab = parentTab.subtabs.find((s) => s.role === "CONTENT");
      if (!contentSubtab) {
        return ApiError(res, "CONTENT subtab not found for this tab", HTTP_404_NOT_FOUND);
      }

      const assessment = await prisma.assessment.create({
        data: {
          tabId,
          subtabId: contentSubtab.subtab_id,
          title,
          type,
          isImmediateFeedback: false,
        },
      });

      return ApiSuccess(res, assessment, `${type} created successfully`, HTTP_201_CREATED);
    }

    return ApiError(res, "Unhandled assessment type", HTTP_400_BAD_REQUEST);
  } catch (err) {
    logger.error("Create Assessment Error:", err);
    return ApiError(res, "Failed to create assessment", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = createAssessment;
