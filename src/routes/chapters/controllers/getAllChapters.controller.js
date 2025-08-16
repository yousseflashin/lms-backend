const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_201_CREATED,
  HTTP_204_NO_CONTENT,
  HTTP_400_BAD_REQUEST,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");


const getAllChapters = async (req, res) => {
  try {
    const { id, courseId } = req.query;

    const where = {};
    if (id) where.id = id;
    if (courseId) where.courseId = courseId;

    const chapters = await prisma.chapter.findMany({
      where,
      include: { course: true, lectures: true },
      orderBy: { order: "asc" },
    });

    if (!chapters.length) {
      return ApiError(res, "No chapters found.", HTTP_404_NOT_FOUND);
    }

    return ApiSuccess(res, chapters, "Chapters fetched successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Get All Chapters error: ${error.message}`);
    return ApiError(res, "Failed to fetch chapters.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};


module.exports = getAllChapters;
