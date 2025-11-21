const logger = require('../configs/logger');
const path = require('path');
const fs = require('fs/promises');
const { transcodeToHlsProgressive } = require('../service/videoProcessing/ffmpegTranscoder');
const {
  consumeVideoJobs,
  sendVideoResult,
  sendVideoFailed,
} = require('../service/videoProcessing/kafkaClient');
const { getVideoRawFolder } = require('../utils/storageCreation');

async function startWorker() {
  logger.info('Video processor worker started, waiting for messages...');

  await consumeVideoJobs(async (payload) => {
    (async () => {
      logger.info(`Received job: ${JSON.stringify(payload)}`);

      if (payload.type !== 'video') {
        logger.warn('Skipping non-video payload');
        return;
      }

      try {
        logger.info(`Processing video: ${payload.path}`);
        const inputPath = payload.path;
        const meta = {
          yearTitle: payload.yearTitle,
          courseTitle: payload.courseTitle,
          lectureTitle: payload.lectureTitle,
          lectureId: payload.lectureId,
          tabTitle: payload.tabTitle,
          subTabTitle: payload.subTabTitle,
          subtabId: payload.subtabId, // ✅ Pass through subtabId
        };

        // ✅ Transcoding to HLS
        const masterPath = await transcodeToHlsProgressive(inputPath, meta);

        const uploadsRoot = path.join(__dirname, '../uploads');
        const rel = path.relative(uploadsRoot, masterPath).replace(/\\/g, '/');

        // ✅ Publish success event
        await sendVideoResult({
          masterManifest: `/videos/${rel}`,
          lecture: payload.lectureTitle,
          yearTitle: payload.yearTitle,
          courseTitle: payload.courseTitle,
          lectureId: payload.lectureId,
          tabTitle: payload.tabTitle,
          subTabTitle: payload.subTabTitle,
          subtabId: payload.subtabId, // ✅ Include subtabId for consumer
        });

        logger.info(`Published video.processed for ${masterPath}`);

        // ✅ Delete RAW folder after successful processing
        try {
          const rawFolder = await getVideoRawFolder(meta);
          await fs.rm(rawFolder.absolutePath, { recursive: true, force: true });
          logger.info(`Deleted RAW folder: ${rawFolder.absolutePath}`);
        } catch (cleanupErr) {
          logger.warn(`Could not delete RAW folder: ${cleanupErr.message}`);
        }

      } catch (err) {
        logger.error('Failed to fully process video', err);

        // ✅ Publish failure event
        await sendVideoFailed({
          error: err.message,
          payload,
        });
      }
    })();
  });
}

module.exports = { startWorker };
