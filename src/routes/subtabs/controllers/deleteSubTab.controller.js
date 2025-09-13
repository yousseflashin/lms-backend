// controllers/subtabs/deleteSubtab.js
const path = require("path");
const fs = require("fs/promises");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { sanitizeName } = require("../../../utils/storageCreation");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const { HTTP_404_NOT_FOUND, HTTP_500_INTERNAL_SERVER_ERROR } = require("../../../utils/statusCodes");

const deleteSubtab = async (req, res) => {
  try {
    const { subtabId } = req.params;

    const subtab = await prisma.subtab.findUnique({
      where: { subtab_id: subtabId },
      include: {
        Tab: {
          include: {
            lecture: {
              include: { chapter: { include: { course: { include: { year: true } } } } },
            },
          },
        },
      },
    });

    if (!subtab) {
      return ApiError(res, "Subtab not found", HTTP_404_NOT_FOUND);
    }

    // Build full folder path
    const lecture = subtab.Tab.lecture;
    const yearTitle = sanitizeName(lecture.chapter.course.year.title);
    const courseTitle = sanitizeName(lecture.chapter.course.title);
    const lectureTitle = sanitizeName(lecture.title);
    const tabTitle = sanitizeName(subtab.Tab.title);
    const subTabTitle = sanitizeName(subtab.title);

    const subtabFolder = path.join(
      "uploads",
      "video-attachment",
      yearTitle,
      courseTitle,
      lectureTitle,
      lecture.lecture_id,
      tabTitle,
      subTabTitle
    );

    // Delete folder recursively
    try {
      await fs.rm(subtabFolder, { recursive: true, force: true });
    } catch (e) {
      logger.warn("Could not delete subtab folder: " + e.message);
    }

    await prisma.subtab.delete({ where: { subtab_id: subtabId } });

    return ApiSuccess(res, {}, "Subtab deleted successfully");
  } catch (err) {
    logger.error("Delete Subtab Error:", err);
    return ApiError(res, "Failed to delete subtab.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteSubtab;
