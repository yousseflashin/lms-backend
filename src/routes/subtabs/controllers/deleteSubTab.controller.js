const path = require("path");
const fs = require("fs/promises");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { sanitizeName } = require("../../../utils/storageCreation");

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

    if (!subtab) return res.status(404).json({ error: "Subtab not found" });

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

    // Delete record
    await prisma.subtab.delete({ where: { subtab_id: subtabId } });

    res.json({ message: "Subtab deleted successfully" });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = deleteSubtab;
