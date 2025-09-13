// controllers/subtabs/createSubtab.js
const prisma = require("../../../configs/prismaClient");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const logger = require("../../../configs/logger");

const createSubtab = async (req, res) => {
  try {
    const { tabId } = req.body;
    const userId = req.user?.user_id;

    if (!userId) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("User ID required"));
    }

    // fetch parent tab
    const parentTab = await prisma.tab.findUnique({ where: { tab_id: tabId } });
    if (!parentTab) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Parent Tab not found"));
    }

    // Prevent manual creation for Exam/Quiz tabs (they are auto-generated)
    if (["EXAM", "QUIZ"].includes(parentTab.type)) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Cannot manually add subtabs to EXAM/QUIZ tabs (they are auto-generated)"));
    }

    // count subtabs for auto-numbering
    const subtabCount = await prisma.subtab.count({
      where: { tabTab_id: tabId },
    });

    const subtabTitle = `${parentTab.title}.${subtabCount + 1}`;

    const subtab = await prisma.subtab.create({
      data: {
        tabTab_id: tabId,
        title: subtabTitle,
        role: "CONTENT", // default content subtab for normal tabs
      },
    });

    return res
      .status(HTTP_201_CREATED)
      .json(new ApiSuccess("Subtab created successfully", subtab));
  } catch (err) {
    logger.error(`Create Subtab Error: ${err.message}`);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to create subtab."));
  }
};

module.exports = createSubtab;
