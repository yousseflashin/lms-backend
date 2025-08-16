const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const listLectures = async (req, res) => {
  try {
    const { chapterId } = req.query;

    const lectures = await prisma.lecture.findMany({
      where: chapterId ? { chapterId } : {},
      include: { attachments: true },
      orderBy: { createdAt: 'desc' },
    });

    return ApiSuccess(res, lectures, "Lectures retrieved successfully.", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`List lectures error: ${err.message}`);
    return ApiError(res, "Failed to fetch lectures.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = listLectures;
