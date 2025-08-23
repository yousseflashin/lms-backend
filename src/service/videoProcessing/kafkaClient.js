// service/videoProcessing/kafkaClient.js
const { sendMessage, consumeMessages } = require('../kafkaHelper');

const VIDEO_UPLOAD_TOPIC = 'video-upload-jobs';
const VIDEO_PROCESSED_TOPIC = process.env.KAFKA_VIDEO_PROCESSED_TOPIC || 'video.processed';
const VIDEO_FAILED_TOPIC = process.env.KAFKA_VIDEO_FAILED_TOPIC || 'video.failed';

async function sendVideoJob(job) {
  return sendMessage(VIDEO_UPLOAD_TOPIC, job);
}

async function consumeVideoJobs(handler) {
  return consumeMessages(VIDEO_UPLOAD_TOPIC, 'video-processor-group', handler);
}

async function sendVideoResult(result) {
  return sendMessage(VIDEO_PROCESSED_TOPIC, {
    type: 'video.processed',
    ...result,
  });
}

async function sendVideoFailed(errorPayload) {
  return sendMessage(VIDEO_FAILED_TOPIC, {
    type: 'video.failed',
    ...errorPayload,
  });
}

async function consumeVideoResults(handler) {
  return consumeMessages(VIDEO_PROCESSED_TOPIC, 'video-result-group', handler);
}

module.exports = {
  sendVideoJob,
  consumeVideoJobs,
  sendVideoResult,
  sendVideoFailed,
  consumeVideoResults,
};
