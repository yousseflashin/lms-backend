// workers/videoProcessorWorker.js
const { kafka } = require('../configs/kafka');
const logger = require('../configs/logger');
const { transcodeToHlsProgressive } = require('../service/videoProcessing/ffmpegTranscoder');
const path = require('path');

const VIDEO_TOPIC = 'video-upload-jobs';
const VIDEO_PROCESSED_TOPIC = process.env.KAFKA_VIDEO_PROCESSED_TOPIC || 'video.processed';
const VIDEO_FAILED_TOPIC = process.env.KAFKA_VIDEO_FAILED_TOPIC || 'video.failed';

async function startWorker() {
  const consumer = kafka.consumer({ groupId: 'video-processor-group' });
  await consumer.connect();
  await consumer.subscribe({ topic: VIDEO_TOPIC, fromBeginning: true });

  const producer = kafka.producer();
  await producer.connect();

  logger.info('Video processor worker started, waiting for messages...');

  await consumer.run({
    autoCommit: false, // ✅ we will manually commit after processing
    eachMessage: async ({ topic, partition, message, heartbeat, pause }) => {
      const payload = JSON.parse(message.value.toString());
      logger.info(`Received job: ${JSON.stringify(payload)}`);

      if (payload.type !== 'video') {
        logger.warn('Skipping non-video payload');
        await consumer.commitOffsets([{ topic, partition, offset: (Number(message.offset) + 1).toString() }]);
        return;
      }

      try {
        logger.info(`Processing video: ${payload.path}`);
        const inputPath = payload.path;
        const meta = {
          yearTitle: payload.yearTitle,
          courseTitle: payload.courseTitle,
          lectureTitle: payload.lectureTitle,
          lectureId: payload.lectureId
        };

        // ✅ This function won't throw on single rendition fail anymore
        const masterPath = await transcodeToHlsProgressive(inputPath, meta);

        const uploadsRoot = path.join(__dirname, '../uploads');
        const rel = path.relative(uploadsRoot, masterPath).replace(/\\/g, '/');
        if (payload.lectureId) {
          try {
            await Lecture.update(
              { videoURL: videoUrl },        // adjust field name
              { where: { id: payload.lectureId } }
            );
            logger.info(`Lecture ${payload.lectureId} updated with video URL`);
          } catch (dbErr) {
            logger.error(`Failed to update lecture ${payload.lectureId} with video URL`, dbErr);
          }
        }

        await producer.send({
          topic: VIDEO_PROCESSED_TOPIC,
          messages: [{
            value: JSON.stringify({
              type: 'video.processed',
              masterManifest: `/videos/${rel}`,
              lecture: payload.lectureTitle,
              yearTitle: payload.yearTitle,
              courseTitle: payload.courseTitle
            })
          }]
        });

        logger.info(`Published video.processed for ${masterPath}`);
      } catch (err) {
        logger.error('Failed to fully process video', err);

        // Optional: send a "failed" event for tracking
        await producer.send({
          topic: VIDEO_FAILED_TOPIC,
          messages: [{ value: JSON.stringify({ error: err.message, payload }) }]
        });
      } finally {
        // ✅ Always commit offset so Kafka doesn’t restart on same message
        await consumer.commitOffsets([{ topic, partition, offset: (Number(message.offset) + 1).toString() }]);
      }
    }
  });
}

module.exports = { startWorker };
