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
      return ApiError(res, "User ID required", HTTP_400_BAD_REQUEST);
    }

    // fetch parent tab
    const parentTab = await prisma.tab.findUnique({ where: { tab_id: tabId } });
    if (!parentTab) {
      return ApiError(res, "Parent Tab not found", HTTP_400_BAD_REQUEST);
    }

    // Prevent manual creation for Exam/Quiz tabs
    if (["EXAM", "QUIZ"].includes(parentTab.type)) {
      return ApiError(
        res,
        "Cannot manually add subtabs to EXAM/QUIZ tabs (they are auto-generated)",
        HTTP_400_BAD_REQUEST
      );
    }

    // count subtabs for auto-numbering
    const subtabCount = await prisma.subtab.count({
      where: { Tab_id: tabId },
    });

    const subtabTitle = `Sub ${parentTab.title}.${subtabCount + 1}`;

    const subtab = await prisma.subtab.create({
      data: {
        Tab_id: tabId,
        title: subtabTitle,
        role: "CONTENT",
      },
    });

    return ApiSuccess(res, subtab, "Subtab created successfully", HTTP_201_CREATED);
  } catch (err) {
    logger.error(`Create Subtab Error: ${err.message}`);
    return ApiError(res, "Failed to create subtab.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = createSubtab;
