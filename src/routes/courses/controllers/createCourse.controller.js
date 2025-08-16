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

// Create Course
const createCourse = async (req, res) => {
  try {
    const { yearId, title, description, mentorId } = req.body;

    if (!yearId || !title) {
      return ApiError(res, "Year ID and title are required.", HTTP_400_BAD_REQUEST);
    }

    const course = await prisma.course.create({
      data: { yearId, title, description, mentorId },
    });

    return ApiSuccess(res, course, "Course created successfully.", HTTP_201_CREATED);
  } catch (error) {
    logger.error(`Create Course error: ${error.message}`);
    return ApiError(res, "Failed to create course.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};



module.exports = createCourse;
