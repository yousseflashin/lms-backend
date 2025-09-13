const path = require("path");
const fs = require("fs/promises");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { getImageFolder, sanitizeName } = require("../../../utils/storageCreation");

const createLecture = async (req, res) => {
  try {
    const { chapterId, title, description, priceCents } = req.body;
    console.log(req.body);
    const lectureTitleSanitized = sanitizeName(title);
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create lecture first (connect to chapter)
      let lecture = await tx.lecture.create({
        data: {
          title,
          description,
          priceCents: priceCents ? parseInt(priceCents, 10) : null,
          chapter: {
            connect: { chapter_id: chapterId }, // ✅ relation connect
          },
        },
      });

      // 2. If file exists, move it and update inside same transaction
      if (req.file) {
        try {
          const { absolutePath, relativePath } = await getImageFolder(
            "lectureCover",
            {
              lectureTitle: lectureTitleSanitized,
              lectureId: lecture.lecture_id.toString(),
            }
          );

          const finalAbsolute = path.join(absolutePath, req.file.filename);
          const finalRelative = path.join(relativePath, req.file.filename);

          await fs.rename(req.file.path, finalAbsolute);

          lecture = await tx.lecture.update({
            where: { lecture_id: lecture.lecture_id },
            data: { coverPhoto: finalRelative },
          });
        } catch (err) {
          logger.error(`Cover photo move error for lecture ${lecture.lecture_id}: ${err.message}`);
        }
      }

      return lecture;
    });

    res.status(201).json(result);
  } catch (err) {
    logger.error(`Lecture creation failed: ${err.message}`);
    res.status(400).json({ error: err.message });
  }
};

module.exports = createLecture;
