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


const deleteChapter = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.chapter.delete({
      where: { id },
    });

    return ApiSuccess(res, null, "Chapter deleted successfully.", HTTP_204_NO_CONTENT);
  } catch (error) {
    logger.error(`Delete Chapter error: ${error.message}`);
    return ApiError(res, "Failed to delete chapter.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteChapter;
