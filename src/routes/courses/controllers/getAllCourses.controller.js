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


const getAllCourses = async (req, res) => {
  try {
    const { id, yearId, mentorId } = req.query;

    const where = {};
    if (id) where.id = id;
    if (yearId) where.yearId = yearId;
    if (mentorId) where.mentorId = mentorId;

    const courses = await prisma.course.findMany({
      where,
      include: { chapters: true, year: true, mentor: true },
      orderBy: { createdAt: "desc" },
    });

    if (!courses.length) {
      return ApiError(res, "No courses found.", HTTP_404_NOT_FOUND);
    }

    return ApiSuccess(res, courses, "Courses fetched successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Get All Courses error: ${error.message}`);
    return ApiError(res, "Failed to fetch courses.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};





module.exports = getAllCourses;
