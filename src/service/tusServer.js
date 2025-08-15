const path = require('path');
const { Server, EVENTS } = require('@tus/server');
const { FileStore } = require('@tus/file-store');
const fs = require('fs/promises');
const logger = require('../configs/logger');

const {
  getVideoRawFolder,
  ensureDir,
  sanitizeName
} = require('../utils/storageCreation');

const {
  generateVideoFilename,
} = require('../utils/fileNamingUtils');

const { sendVideoJob } = require('../service/videoProcessing/kafkaClient');

const uploadDir = path.join(__dirname, '../../uploads/tus-temp');
ensureDir(uploadDir).catch(err =>
  logger.error('Failed to create tus temp dir', err)
);

// Helper to decode base64 strings
function decodeBase64(str = '') {
  try {
    return Buffer.from(str, 'base64').toString('utf-8');
  } catch {
    return str;
  }
}

const server = new Server({
  path: '/api/lecture/files',
  datastore: new FileStore({
    directory: uploadDir,
  }),
});

// Handle upload completion AFTER response sent
server.on(EVENTS.POST_FINISH, async (req, res, upload) => {
  logger.info(`✅ Upload ${upload.id} finished`);

  try {
    logger.info(`Upload dir: ${uploadDir}`);

    const infoFilePath = path.join(uploadDir, `${upload.id}.json`);
    logger.info(`Reading upload info from: ${infoFilePath}`);

    const raw = await fs.readFile(infoFilePath, "utf8");
    logger.info(`Raw upload info: ${raw}`);

    const info = JSON.parse(raw);
    logger.info(`Parsed upload info:`, info);

    const metadataObj = info.metadata || {};
    logger.info("Decoded metadata:", metadataObj);

    const {
      filename: originalName = 'file',
      type: fileType = 'unknown',
      yearTitle,
      courseTitle,
      lectureNumber,
      quality,
      date
    } = metadataObj;

    const tempFilePath = path.join(uploadDir, upload.id);

    if (fileType !== 'video') {
      logger.warn(`⚠️ Unknown file type uploaded: ${fileType}`);
      return;
    }

    if (!yearTitle || !courseTitle || !lectureNumber || !quality || !date) {
      logger.error('❌ Missing required video metadata, skipping processing');
      return;
    }

    const destFolder = await getVideoRawFolder({
      yearTitle,
      courseTitle,
      lectureNumber,
    });
    await ensureDir(destFolder);

    logger.info(`📂 Destination folder: ${destFolder}`);

    const safeQuality = sanitizeName(quality);
    const newName = generateVideoFilename(originalName, safeQuality);
    const destPath = path.join(destFolder, newName);

    // Move the uploaded file
    const stat = await fs.stat(tempFilePath).catch(() => null);
    if (!stat) {
      logger.error(`❌ Temp file not found at ${tempFilePath}`);
      return;
    }

    await fs.rename(tempFilePath, destPath);
    logger.info(`📦 File moved to ${destPath}`);

    // Send video processing job
    await sendVideoJob({
      type: 'video',
      path: destPath,
      yearTitle,
      courseTitle,
      lectureNumber,
      quality: safeQuality,
      date,
      filename: newName,
    });

    logger.info(`🚀 Published video.uploaded job for ${destPath}`);
  } catch (err) {
    logger.error(`Error in POST_FINISH handler: ${err.stack || err}`);
  }
});


module.exports = server;
