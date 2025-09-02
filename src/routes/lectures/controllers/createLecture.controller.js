const path = require('path');
const fs = require('fs/promises');
const prisma = require('../../../configs/prismaClient');
const logger = require('../../../configs/logger');
const {
  getVideoRawFolder,
  sanitizeName,
  getVideoHlsFolder
} = require('../../../utils/storageCreation');
const { generateVideoFilename } = require('../../../utils/fileNamingUtils');
const { sendVideoJob } = require('../../../service/videoProcessing/kafkaClient');
const redisClient = require('../../../configs/redis');

const createLecture = async (req, res) => {
  try {
    const {
      chapterId,
      title,
      description,
      durationSec,
      priceCents,
      purchasable,
      attachments,
    } = req.body;

    const userId = req.user.id;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    // ------------------- 1. Fetch latest pending upload for the user -------------------
    const keys = await redisClient.keys(`pendingUpload:${userId}`);
    if (!keys || keys.length === 0) {
      return res.status(400).json({ error: 'No uploaded file found in Redis' });
    }

    const uploadDataRaw = await redisClient.get(keys[0]);
    if (!uploadDataRaw) {
      return res.status(400).json({ error: 'Upload expired in Redis' });
    }

    const { tempFilePath, originalName } = JSON.parse(uploadDataRaw);
    const stat = await fs.stat(tempFilePath).catch(() => null);
    if (!stat) {
      return res.status(400).json({ error: 'Temp file not found on disk' });
    }

    // ------------------- 2. Fetch chapter -> course -> year info -------------------
    const chapterWithCourse = await prisma.chapter.findUnique({
      where: { id: chapterId },
      include: {
        course: { include: { year: true } }
      }
    });

    if (!chapterWithCourse) {
      return res.status(400).json({ error: 'Chapter not found' });
    }

    const yearTitle = chapterWithCourse.course.year.title;
    const courseTitle = chapterWithCourse.course.title;
    const lectureTitleSanitized = sanitizeName(title);

    // ------------------- 3. Create Lecture in DB first (to get lectureId) -------------------
    const lecture = await prisma.lecture.create({
      data: {
        chapterId,
        title,
        description,
        durationSec,
        priceCents,
        purchasable,
        videoProcessState: 'pending',
        attachments: attachments?.length
          ? {
              create: attachments.map(att => ({
                type: att.type,
                title: att.title,
                fileUrl: att.fileUrl,
                fileSize: att.fileSize,
                metadata: att.metadata
              }))
            }
          : undefined
      },
      include: { attachments: true }
    });

    // ------------------- 4. Move video to raw folder -------------------
    logger.info(`lectureTitle: ${lectureTitleSanitized}, lectureId: ${lecture.id}`);

    const destFolder = await getVideoRawFolder({
      yearTitle,
      courseTitle,
      lectureTitle: lectureTitleSanitized,
      lectureId: lecture.id
    });

    const masterURL = await getVideoHlsFolder({
      yearTitle,
      courseTitle,
      lectureTitle: lectureTitleSanitized,
      lectureId: lecture.id
    });

    const safeQuality = 'raw'; // always raw
    const newName = generateVideoFilename(originalName, safeQuality);
    const destPath = path.join(destFolder.absolutePath, newName);

    await fs.rename(tempFilePath, destPath);

    // ------------------- 5. Update Lecture with videoUrl -------------------
    const updatedLecture = await prisma.lecture.update({
      where: { id: lecture.id },
      data: {
        videoUrl: path.join(masterURL.relativePath, 'master.m3u8')
      },
      include: { attachments: true }
    });

    // ------------------- 6. Send video processing job to Kafka -------------------
    await sendVideoJob({
      type: 'video',
      path: destPath,
      yearTitle,
      courseTitle,
      lectureTitle: lectureTitleSanitized,
      lectureId: lecture.id,
      quality: safeQuality,
      date: new Date(),
      filename: newName
    });

    logger.info(`🚀 Published video.uploaded job for lecture ${lecture.id}`);

    // ------------------- 7. Cleanup Redis -------------------
    await redisClient.del(keys[0]);

    res.status(201).json(updatedLecture);
  } catch (err) {
    logger.error(err);
    res.status(400).json({ error: err.message });
  }
};

module.exports = createLecture;
