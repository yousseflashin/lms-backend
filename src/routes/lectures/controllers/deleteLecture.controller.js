const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const deleteLecture = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.lecture.delete({ where: { id } });

    return ApiSuccess(res, null, "Lecture deleted successfully.", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`Delete lecture error: ${err.message}`);
    return ApiError(res, "Failed to delete lecture.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteLecture;
