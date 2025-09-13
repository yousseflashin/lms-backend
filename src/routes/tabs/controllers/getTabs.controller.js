const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const getTab = async (req, res) => {
  try {
    const { tabId } = req.body;
    const filter = {}
    if (tabId) filter.tab_id = tabId;
    const tab = await prisma.tab.findUnique({ where: filter });

    if (!tab) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Tab not found"));
    }

    return res
      .status(200)
      .json(new ApiSuccess("Tab fetched successfully", tab));
  } catch (err) {
    logger.error("Error fetching tab:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to fetch tab"));
  }
};

module.exports = getTab;
