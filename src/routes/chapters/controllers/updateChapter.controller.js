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

const updateChapter = async (req, res) => {
  try {
    const { id } = req.params;
    const { courseId, title, order } = req.body;

    const updatedChapter = await prisma.chapter.update({
      where: { id },
      data: { courseId, title, order },
    });

    return ApiSuccess(res, updatedChapter, "Chapter updated successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Update Chapter error: ${error.message}`);
    return ApiError(res, "Failed to update chapter.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};


module.exports = updateChapter;
