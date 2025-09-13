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
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("lectureId is required"));
    }
    if (type && !["NORMAL", "EXAM", "QUIZ"].includes(type)) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Invalid tab type"));
    }

    // count existing tabs to generate sequential title
    const tabCount = await prisma.tab.count({ where: { lectureId } });
    const baseTitle = type && type !== "NORMAL" ? `${type}` : "Tab";
    const tabTitle = `${baseTitle} ${tabCount + 1}`;

    const tab = await prisma.tab.create({
      data: { lectureId, title: tabTitle, type: type || "NORMAL" },
    });

    // Auto-create 3 subtabs for EXAM or QUIZ with the exact naming you asked
    if (["EXAM", "QUIZ"].includes(tab.type)) {
      const firstTitle = tab.type === "QUIZ" ? "Quiz" : "Exam";
      const secondTitle = "See Your Answers";
      const thirdTitle = tab.type === "QUIZ" ? "Solve the Quiz" : "Solve the Exam";

      // createMany is OK (we don't need the returned subtabs here)
      await prisma.subtab.createMany({
        data: [
          { tabTab_id: tab.tab_id, title: firstTitle, role: "CONTENT" },
          { tabTab_id: tab.tab_id, title: secondTitle, role: "ANSWERS" },
          { tabTab_id: tab.tab_id, title: thirdTitle, role: "SOLUTION_VIDEO" },
        ],
      });
    }

    return res
      .status(HTTP_201_CREATED)
      .json(new ApiSuccess("Tab created successfully", tab));
  } catch (err) {
    logger.error("Error creating tab:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to create tab"));
  }
};

module.exports = createTab;
