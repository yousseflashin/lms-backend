// controllers/assessments/createAssessment.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Creates:
 * - TEST_YOURSELF (requires subtabId) -> sets isImmediateFeedback = true
 * - EXAM / QUIZ (attach to CONTENT subtab of the EXAM/QUIZ tab)
 *
 * expected req.body:
 * - type: "TEST_YOURSELF" | "EXAM" | "QUIZ"
 * - title
 * - subtabId (required for TEST_YOURSELF)
 * - tabId (recommended for EXAM/QUIZ but will search parent tab's content subtab)
 */
const createAssessment = async (req, res) => {
  try {
    const { type, title, subtabId, tabId, isImmediateFeedback } = req.body;

    if (!type || !title) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("type and title are required"));
    }

    if (!["TEST_YOURSELF", "EXAM", "QUIZ"].includes(type)) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Invalid assessment type"));
    }

    // TEST_YOURSELF: must be attached to a specific subtab (normal content subtab)
    if (type === "TEST_YOURSELF") {
      if (!subtabId) {
        return res
          .status(HTTP_400_BAD_REQUEST)
          .json(new ApiError("subtabId is required for TEST_YOURSELF"));
      }
      const subtab = await prisma.subtab.findUnique({ where: { subtab_id: subtabId } });
      if (!subtab) {
        return res
          .status(HTTP_400_BAD_REQUEST)
          .json(new ApiError("Subtab not found"));
      }
      // create
      const assessment = await prisma.assessment.create({
        data: {
          subtabId,
          title,
          type,
          isImmediateFeedback: true,
        },
      });
      return res
        .status(HTTP_201_CREATED)
        .json(new ApiSuccess("Test yourself created", assessment));
    }

    // EXAM / QUIZ: should be created inside the CONTENT subtab of the parent tab
    if (["EXAM", "QUIZ"].includes(type)) {
      // tabId required
      const parentTabId = tabId;
      if (!parentTabId) {
        return res
          .status(HTTP_400_BAD_REQUEST)
          .json(new ApiError("tabId is required for EXAM/QUIZ"));
      }

      const parentTab = await prisma.tab.findUnique({
        where: { tab_id: parentTabId },
        include: { subtabs: true },
      });
      if (!parentTab || parentTab.type !== type) {
        return res
          .status(HTTP_400_BAD_REQUEST)
          .json(new ApiError(`Parent tab must exist and be of type ${type}`));
      }

      const contentSubtab = parentTab.subtabs.find((s) => s.role === "CONTENT");
      if (!contentSubtab) {
        return res
          .status(HTTP_400_BAD_REQUEST)
          .json(new ApiError("CONTENT subtab not found for this tab"));
      }

      const assessment = await prisma.assessment.create({
        data: {
          tabId: parentTabId,
          subtabId: contentSubtab.subtab_id,
          title,
          type,
          isImmediateFeedback: !!isImmediateFeedback,
        },
      });

      return res
        .status(HTTP_201_CREATED)
        .json(new ApiSuccess(`${type} created successfully`, assessment));
    }

    return res
      .status(HTTP_400_BAD_REQUEST)
      .json(new ApiError("Unhandled assessment type"));
  } catch (err) {
    logger.error("Create Assessment Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to create assessment"));
  }
};

module.exports = createAssessment;
