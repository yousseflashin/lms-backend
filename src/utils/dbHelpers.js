const prisma = require('../configs/prismaClient');
const logger = require('../configs/logger');

async function markLectureReady(lectureId, masterUrl, durationSec) {
  try {
    await prisma.lecture.update({
      where: { lecture_id: lectureId },
      data: { videoProcessState: 'ready', durationSec: Math.round(durationSec) },
    });
    logger.info(`[DB] Lecture ${lectureId} marked ready.`);
  } catch (e) {
    logger.error(`[DB] Failed to update Lecture ${lectureId}: ${e.message}`);
  }
}

async function markLectureDone(lectureId) {
  try {
    await prisma.lecture.update({
      where: { lecture_id: lectureId },
      data: { videoProcessState: 'done' },
    });
    logger.info(`[DB] Lecture ${lectureId} marked done.`);
  } catch (e) {
    logger.error(`[DB] Failed to finalize Lecture ${lectureId}: ${e.message}`);
  }
}

module.exports = { markLectureReady, markLectureDone };
