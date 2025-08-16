const path = require('path');
const { Server, EVENTS } = require('@tus/server');
const { FileStore } = require('@tus/file-store');
const fs = require('fs/promises');
const logger = require('../configs/logger');
const redisClient = require('../configs/redis'); // use your global Redis

const uploadDir = path.join(__dirname, '../../uploads/tus-temp');
fs.mkdir(uploadDir, { recursive: true }).catch(err =>
  logger.error('Failed to create tus temp dir', err)
);

const server = new Server({
  path: '/api/lecture/files',
  datastore: new FileStore({ directory: uploadDir }),
});

server.on(EVENTS.POST_FINISH, async (req, res, upload) => {
  logger.info(`✅ Upload finished: ${upload.id}`);

  try {
    const infoFilePath = path.join(uploadDir, `${upload.id}.json`);
    const raw = await fs.readFile(infoFilePath, "utf8");
    const info = JSON.parse(raw);
    const metadata = info.metadata || {};
    const { filename, type = 'video', userId } = metadata;

  
    // Store temp info in Redis (expires in 24h)
    const redisKey = `pendingUpload:${userId}`;
    await redisClient.set(redisKey, JSON.stringify({
      tempFilePath: path.join(uploadDir, upload.id),
      originalName: filename,
      metadata,
    }), 'EX', 24 * 3600);

    logger.info(`📝 Stored upload info in Redis: ${redisKey}`);
  } catch (err) {
    logger.error(`Error storing upload in Redis: ${err.stack || err}`);
  }
});

module.exports = server;
