// controllers/subtabs/deleteSubtab.js
const path = require("path");
const fs = require("fs/promises");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const {
  sanitizeName,
  getVideoRawFolder,
  getVideoHlsFolder,
  getAttachmentFolder,
} = require("../../../utils/storageCreation");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_404_NOT_FOUND,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");

const deleteSubtab = async (req, res) => {
  try {
    const { subtabId } = req.params;

    // Fetch Subtab with relations
    const subtab = await prisma.subtab.findUnique({
      where: { subtab_id: subtabId },
      include: {
        Tab: {
          include: {
            lecture: {
              include: {
                chapter: { include: { year: { include: { course: true } } } },
              },
            },
          },
        },
        attachments: true,
      },
    });

    if (!subtab) {
      return ApiError(res, "Subtab not found", HTTP_404_NOT_FOUND);
    }

    // Build paths using utils (same as update)
    const lecture = subtab.Tab.lecture;
    const yearTitle = sanitizeName(lecture.chapter.year.title);
    const courseTitle = sanitizeName(lecture.chapter.year.course.title);
    const lectureTitle = sanitizeName(lecture.title);
    const tabTitle = sanitizeName(subtab.Tab.title);
    const subTabTitle = sanitizeName(subtab.title);

    try {
      // Delete video raw + HLS folders if exist
      const rawFolder = await getVideoRawFolder({
        yearTitle,
        courseTitle,
        lectureTitle,
        lectureId: lecture.lecture_id,
        tabTitle,
        subTabTitle,
      });

      const hlsFolder = await getVideoHlsFolder({
        yearTitle,
        courseTitle,
        lectureTitle,
        lectureId: lecture.lecture_id,
        tabTitle,
        subTabTitle,
      });

      await fs.rm(rawFolder.absolutePath, { recursive: true, force: true });
      await fs.rm(hlsFolder.absolutePath, { recursive: true, force: true });

      // Delete attachments folders
      for (const att of subtab.attachments) {
        const folder = await getAttachmentFolder(att.type.toLowerCase(), {
          yearTitle,
          courseTitle,
          lectureTitle,
          lectureId: lecture.lecture_id,
          tabTitle,
          subTabTitle,
        });
        await fs.rm(folder.absolutePath, { recursive: true, force: true });
      }
    } catch (e) {
      logger.warn(`Could not fully clean up files for subtab ${subtabId}: ${e.message}`);
    }

    // Delete subtab (will also cascade attachments if relation is set up)
    await prisma.subtab.delete({ where: { subtab_id: subtabId } });

    return ApiSuccess(res, {}, "Subtab deleted successfully", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`Delete Subtab Error: ${err.message}`);
    return ApiError(res, "Failed to delete subtab.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteSubtab;
