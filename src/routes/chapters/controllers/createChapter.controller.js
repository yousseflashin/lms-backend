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

// Create Chapter
const createChapter = async (req, res) => {
  try {
    const { courseId, title, order } = req.body;

    if (!courseId || !title || typeof order !== "number") {
      return ApiError(res, "Course ID, title, and order are required.", HTTP_400_BAD_REQUEST);
    }

    const chapter = await prisma.chapter.create({
      data: { courseId, title, order },
    });

    return ApiSuccess(res, chapter, "Chapter created successfully.", HTTP_201_CREATED);
  } catch (error) {
    logger.error(`Create Chapter error: ${error.message}`);
    return ApiError(res, "Failed to create chapter.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};





module.exports = createChapter;
