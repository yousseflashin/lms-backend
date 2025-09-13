const path = require("path");
const fs = require("fs/promises");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const deleteLecture = async (req, res) => {
  try {
    const { id } = req.params;

    const lecture = await prisma.lecture.findUnique({ where: { lecture_id: id } });
    if (!lecture) {
      return ApiError(res, "Lecture not found.", HTTP_404_NOT_FOUND);
    }

    // Delete cover file if exists
    if (lecture.coverPhoto) {
      const oldPath = path.join(process.cwd(), lecture.coverPhoto);
      fs.unlink(oldPath).catch(() => { });
    }

    await prisma.lecture.delete({ where: { lecture_id: id } });

    return ApiSuccess(res, null, "Lecture deleted successfully.", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`Delete lecture error: ${err.message}`);
    return ApiError(res, "Failed to delete lecture.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteLecture;
