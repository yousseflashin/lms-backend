// controllers/tabs/deleteTab.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const deleteTab = async (req, res) => {
  try {
    const { tabId } = req.params;

    await prisma.subtab.deleteMany({ where: { Tab_id: tabId } });
    await prisma.tab.delete({ where: { tab_id: tabId } });


    return ApiSuccess(res, {}, "Tab deleted successfully");
  } catch (err) {
    logger.error("Error deleting tab:", err);
    return ApiError(res, "Failed to delete tab", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteTab;
