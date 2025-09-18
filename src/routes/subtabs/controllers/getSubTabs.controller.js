// controllers/subtabs/listSubtabs.js
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");

const listSubtabs = async (req, res) => {
  try {
    const { subtabId, lectureId, tabId, title, hasVideo, createdFrom, createdTo } = req.query;

    const filters = {};
    if (subtabId) filters.subtab_id = subtabId;
    if (lectureId) filters.lecture_id = lectureId;
    if (tabId) filters.Tab_id = tabId;
    if (title) filters.title = { contains: title };
    if (hasVideo) filters.videoUrl = hasVideo === "true" ? { not: null } : null;
    if (createdFrom || createdTo) {
      filters.createdAt = {};
      if (createdFrom) filters.createdAt.gte = new Date(createdFrom);
      if (createdTo) filters.createdAt.lte = new Date(createdTo);
    }

    const subtabs = await prisma.subtab.findMany({
      where: filters,
      include: { attachments: true },
      orderBy: { createdAt: "desc" },
    });

    return ApiSuccess(res, subtabs, "Subtabs fetched successfully.", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`List Subtabs Error: ${err.message}`);
    return ApiError(res, "Failed to fetch subtabs.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = listSubtabs;
