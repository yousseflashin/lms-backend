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
const { getImageFolder } = require("../../../utils/storageCreation");

const updateChapter = async (req, res) => {
  try {
    const { id } = req.params;
    const { removeCover, ...updateData } = req.body;

    const chapter = await prisma.chapter.findUnique({
      where: { chapter_id: id },
    });

    if (!chapter) {
      return ApiError(res, "Chapter not found.", HTTP_404_NOT_FOUND);
    }

    // Handle image updates
    if (req.file) {
      try {
        const chapterTitleSanitized = (updateData.title || chapter.title).replace(/[^a-z0-9]/gi, "_");

        const { absolutePath, relativePath } = await getImageFolder("chapterCover", {
          chapterTitle: chapterTitleSanitized,
          chapterId: chapter.chapter_id,
        });

        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        // Delete old cover if exists
        if (chapter.coverPhoto) {
          const oldPath = path.join(process.cwd(), chapter.coverPhoto);
          fs.unlink(oldPath).catch(() => { });
        }

        updateData.coverPhoto = finalRelative;
      } catch (err) {
        logger.error(`Cover move error for chapter ${chapter.chapter_id}: ${err.message}`);
      }
    }

    const updatedChapter = await prisma.chapter.update({
      where: { chapter_id: id },
      data: updateData,
    });

    return ApiSuccess(res, updatedChapter, "Chapter updated successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Update Chapter error: ${error.message}`);
    return ApiError(res, "Failed to update chapter.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateChapter;
