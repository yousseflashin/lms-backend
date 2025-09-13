const path = require("path");
const fs = require("fs/promises");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_201_CREATED,
  HTTP_400_BAD_REQUEST,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { getImageFolder } = require("../../../utils/storageCreation"); // adjust path if needed

// Create Chapter
const createChapter = async (req, res) => {
  try {
    const { yearId, title, order } = req.body;

    // Validation
    if (!yearId || !title || typeof order !== "number") {
      return ApiError(
        res,
        "Year ID, title, and numeric order are required.",
        HTTP_400_BAD_REQUEST
      );
    }

    // Ensure year exists (and belongs to a course)
    const yearExists = await prisma.year.findUnique({
      where: { year_id: yearId },
      include: { course: true },
    });

    if (!yearExists) {
      return ApiError(res, "Year not found.", HTTP_404_NOT_FOUND);
    }

    // Transaction to create chapter + move cover
    const chapter = await prisma.$transaction(async (tx) => {
      // 1. Create chapter first
      const newChapter = await tx.chapter.create({
        data: {
          yearId,
          title,
          order,
        },
      });

      // 2. If cover file uploaded → move & update
      if (req.file) {
        const chapterTitleSanitized = title.replace(/[^a-z0-9]/gi, "_");

        const { absolutePath, relativePath } = await getImageFolder(
          "chapterCover",
          {
            chapterTitle: chapterTitleSanitized,
            chapterId: newChapter.chapter_id.toString(),
          }
        );

        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        return await tx.chapter.update({
          where: { chapter_id: newChapter.chapter_id },
          data: { coverPhoto: finalRelative },
        });
      }

      return newChapter;
    });

    return ApiSuccess(
      res,
      chapter,
      "Chapter created successfully.",
      HTTP_201_CREATED
    );
  } catch (error) {
    logger.error(`Create Chapter error: ${error.message}`);
    return ApiError(
      res,
      "Failed to create chapter.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = createChapter;
