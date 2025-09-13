// controllers/tabs/updateTab.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const updateTab = async (req, res) => {
  try {
    const { tabId } = req.params;
    const { title } = req.body;

    if (!title) {
      return ApiError(res, "Title is required", HTTP_400_BAD_REQUEST);
    }

    const tab = await prisma.tab.update({
      where: { tab_id: tabId },
      data: { title },
    });

    return ApiSuccess(res, tab, "Tab updated successfully");
  } catch (err) {
    logger.error("Error updating tab:", err);
    return ApiError(res, "Failed to update tab", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateTab;
