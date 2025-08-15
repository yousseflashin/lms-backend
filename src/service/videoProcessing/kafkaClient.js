// service/videoProcessing/kafkaClient.js
const { sendMessage, consumeMessages } = require('../kafkaHelper');

const VIDEO_UPLOAD_TOPIC = 'video-upload-jobs';
const VIDEO_RESULT_TOPIC = 'video-processing-results';

async function sendVideoJob(job) {
  return sendMessage(VIDEO_UPLOAD_TOPIC, job);
}

async function consumeVideoJobs(handler) {
  return consumeMessages(VIDEO_UPLOAD_TOPIC, 'video-processor-group', handler);
}

async function sendVideoResult(result) {
  return sendMessage(VIDEO_RESULT_TOPIC, result);
}

async function consumeVideoResults(handler) {
  return consumeMessages(VIDEO_RESULT_TOPIC, 'video-result-group', handler);
}

module.exports = {
  sendVideoJob,
  consumeVideoJobs,
  sendVideoResult,
  consumeVideoResults,
};
