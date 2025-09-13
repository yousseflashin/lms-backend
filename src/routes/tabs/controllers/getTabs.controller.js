// controllers/tabs/getTab.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const getTab = async (req, res) => {
  try {
    const { tabId } = req.query;

    if (!tabId) {
      return ApiError(res, "tabId is required", HTTP_400_BAD_REQUEST);
    }

    const tab = await prisma.tab.findUnique({
      where: { tab_id: tabId },
      include: { subtabs: true },
    });

    if (!tab) {
      return ApiError(res, "Tab not found", HTTP_400_BAD_REQUEST);
    }

    return ApiSuccess(res, tab, "Tab fetched successfully");
  } catch (err) {
    logger.error("Error fetching tab:", err);
    return ApiError(res, "Failed to fetch tab", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getTab;
