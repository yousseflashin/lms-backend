// controllers/tabs/createTab.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const createTab = async (req, res) => {
  try {
    const { lectureId, type } = req.body;

    if (!lectureId) {
      return ApiError(res, "lectureId is required", HTTP_400_BAD_REQUEST);
    }
    if (type && !["NORMAL", "EXAM", "QUIZ"].includes(type)) {
      return ApiError(res, "Invalid tab type", HTTP_400_BAD_REQUEST);
    }

    // count existing tabs to generate sequential title
    const tabCount = await prisma.tab.count({ where: { lectureId } });
    const baseTitle = type && type !== "NORMAL" ? `${type}` : "Tab";
    const tabTitle = `${baseTitle} ${tabCount + 1}`;

    const tab = await prisma.tab.create({
      data: { lectureId, title: tabTitle, type: type || "NORMAL" },
    });

    // Auto-create 3 subtabs for EXAM or QUIZ
    if (["EXAM", "QUIZ"].includes(tab.type)) {
      const firstTitle = tab.type === "QUIZ" ? "Quiz" : "Exam";
      const secondTitle = "See Your Answers";
      const thirdTitle = tab.type === "QUIZ" ? "Solve the Quiz" : "Solve the Exam";

      const createdSubtabs = await prisma.subtab.createMany({
        data: [
          { Tab_id: tab.tab_id, title: firstTitle, role: "CONTENT" },
          { Tab_id: tab.tab_id, title: secondTitle, role: "ANSWERS" },
          { Tab_id: tab.tab_id, title: thirdTitle, role: "SOLUTION_VIDEO" },
        ],
      });

      // Fetch the CONTENT subtab
      const contentSubtab = await prisma.subtab.findFirst({
        where: { Tab_id: tab.tab_id, role: "CONTENT" },
      });

      // Auto-create Assessment for the CONTENT subtab
      if (contentSubtab) {
        await prisma.assessment.create({
          data: {
            tabId: tab.tab_id,
            subtabId: contentSubtab.subtab_id,
            title: `${tab.type}`,
            type: tab.type
          },
        });
      }
    }

    return ApiSuccess(res, tab, "Tab created successfully", HTTP_201_CREATED);
  } catch (err) {
    logger.error("Error creating tab:", err);
    return ApiError(res, "Failed to create tab", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = createTab;
