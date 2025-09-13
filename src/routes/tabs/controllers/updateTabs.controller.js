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
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Title is required"));
    }

    const tab = await prisma.tab.update({
      where: { tab_id: tabId },
      data: { title },
    });

    return res
      .status(200)
      .json(new ApiSuccess("Tab updated successfully", tab));
  } catch (err) {
    logger.error("Error updating tab:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to update tab"));
  }
};

module.exports = updateTab;
