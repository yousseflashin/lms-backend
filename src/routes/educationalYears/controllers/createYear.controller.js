const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const createYear = async (req, res) => {
  try {
    const { courseId, title, grade } = req.body;

    if (!courseId || !title) {
      return ApiError(res, "Course ID and title are required.", HTTP_400_BAD_REQUEST);
    }

    // Ensure course exists
    const course = await prisma.course.findUnique({
      where: { course_id: courseId },
    });
    if (!course) {
      return ApiError(res, "Course not found.", HTTP_400_BAD_REQUEST);
    }

    const year = await prisma.year.create({
      data: {
        courseId,
        title,
        grade: grade || null,
      },
    });

    return ApiSuccess(res, year, "Year created successfully.", HTTP_201_CREATED);
  } catch (error) {
    logger.error(`Create Year error: ${error.message}`);
    return ApiError(res, "Failed to create year.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = createYear;
