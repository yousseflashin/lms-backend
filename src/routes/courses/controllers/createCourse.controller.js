const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_201_CREATED,
  HTTP_400_BAD_REQUEST,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const createCourse = async (req, res) => {
  try {
    const mentorId = req.user?.user_id; // Optional mentorId from authenticated user
    const { title, description } = req.body;

    if (!title) {
      return ApiError(res, "Title is required.", HTTP_400_BAD_REQUEST);
    }

    // ✅ If mentorId provided, ensure mentor exists
    if (mentorId) {
      const mentor = await prisma.user.findUnique({ where: { user_id: mentorId } });
      if (!mentor) {
        return ApiError(res, "Mentor not found.", HTTP_404_NOT_FOUND);
      }
    }

    // ✅ Prevent duplicate course title
    const existingCourse = await prisma.course.findFirst({
      where: { title: { equals: title, mode: "insensitive" } },
    });
    if (existingCourse) {
      return ApiError(res, "A course with this title already exists.", HTTP_400_BAD_REQUEST);
    }

    // ✅ Create course
    const course = await prisma.course.create({
      data: {
        title,
        description: description || null,
        mentorId: mentorId || null,
      },
      include: {
        years: true,
        mentor: true,
      },
    });

    return ApiSuccess(res, course, "Course created successfully.", HTTP_201_CREATED);
  } catch (error) {
    logger.error(`Create Course error: ${error.message}`);
    return ApiError(res, "Failed to create course.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = createCourse;
