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

const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.course.delete({
      where: { course_id: id },
    });

    return ApiSuccess(res, null, "Course deleted successfully.", HTTP_204_NO_CONTENT);
  } catch (error) {
    logger.error(`Delete Course error: ${error.message}`);
    return ApiError(res, "Failed to delete course.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteCourse;
