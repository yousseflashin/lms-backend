// workers/videoProcessorWorker.js
const logger = require('../configs/logger');
const path = require('path');
const { transcodeToHlsProgressive } = require('../service/videoProcessing/ffmpegTranscoder');
const {
  consumeVideoJobs,
  sendVideoResult,
  sendVideoFailed,
} = require('../service/videoProcessing/kafkaClient');

async function startWorker() {
  logger.info('Video processor worker started, waiting for messages...');

  await consumeVideoJobs(async (payload) => {
    // Run each job in its own async task so jobs don’t block each other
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
          subTabTitle: payload.subTabTitle
        };

        // ✅ Transcoding (runs in parallel with other jobs)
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
          subTabTitle: payload.subTabTitle
        });

        logger.info(`Published video.processed for ${masterPath}`);
      } catch (err) {
        logger.error('Failed to fully process video', err);

        // ✅ Publish failure event
        await sendVideoFailed({
          error: err.message,
          payload,
        });
      }
    })(); // <-- fire-and-forget async job
  });
}

module.exports = { startWorker };
