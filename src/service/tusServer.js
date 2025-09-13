const path = require('path');
const fs = require('fs/promises');
const { EVENTS } = require('@tus/server');
const redisClient = require('../configs/redis');
const logger = require('../configs/logger');
const { tusServer, uploadDir } = require('../configs/tus');

async function handleTusFinish(upload) {
  try {
    const infoFilePath = path.join(uploadDir, `${upload.id}.json`);
    const raw = await fs.readFile(infoFilePath, 'utf8');
    const info = JSON.parse(raw);
    const metadata = info.metadata || {};
    const { filename, type = 'video', userId, subtab_id } = metadata;

    // Store temp info in Redis (expires in 24h)
    const redisKey = `pendingUpload:${userId}:${subtab_id}`;
    await redisClient.set(
      redisKey,
      JSON.stringify({
        tempFilePath: path.join(uploadDir, upload.id),
        originalName: filename,
        metadata,
      }),
      'EX',
      24 * 3600
    );

    logger.info(`📝 Stored upload info in Redis: ${redisKey}`);
  } catch (err) {
    logger.error(`❌ Error storing upload in Redis: ${err.stack || err}`);
  }
}

tusServer.on(EVENTS.POST_FINISH, async (req, res, upload) => {
  await handleTusFinish(upload);
});

module.exports = tusServer;
