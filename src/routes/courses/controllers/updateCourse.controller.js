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


const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const { yearId, title, description, mentorId } = req.body;

    const updatedCourse = await prisma.course.update({
      where: { id },
      data: { yearId, title, description, mentorId },
    });

    return ApiSuccess(res, updatedCourse, "Course updated successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Update Course error: ${error.message}`);
    return ApiError(res, "Failed to update course.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};



module.exports = updateCourse;

