const path = require("path");
const fs = require("fs/promises");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_204_NO_CONTENT,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const deleteChapter = async (req, res) => {
  try {
    const { id } = req.params;

    const chapter = await prisma.chapter.findUnique({
      where: { chapter_id: id },
    });

    if (!chapter) {
      return ApiError(res, "Chapter not found.", HTTP_404_NOT_FOUND);
    }

    // Delete cover if exists
    if (chapter.coverPhoto) {
      const oldPath = path.join(process.cwd(), chapter.coverPhoto);
      fs.unlink(oldPath).catch(() => { });
    }

    await prisma.chapter.delete({
      where: { chapter_id: id },
    });

    return ApiSuccess(res, null, "Chapter deleted successfully.", HTTP_204_NO_CONTENT);
  } catch (error) {
    logger.error(`Delete Chapter error: ${error.message}`);
    return ApiError(res, "Failed to delete chapter.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteChapter;
