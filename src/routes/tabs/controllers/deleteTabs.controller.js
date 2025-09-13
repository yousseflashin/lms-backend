const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const deleteTab = async (req, res) => {
  try {
    const { tabId } = req.params;

    await prisma.tab.delete({ where: { tab_id: tabId } });

    return res
      .status(200)
      .json(new ApiSuccess("Tab deleted successfully"));
  } catch (err) {
    logger.error("Error deleting tab:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to delete tab"));
  }
};

module.exports = deleteTab;
