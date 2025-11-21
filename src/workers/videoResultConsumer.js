const logger = require('../configs/logger');
const prisma = require('../configs/prismaClient');
const { consumeVideoResults } = require('../service/videoProcessing/kafkaClient');

async function startConsumer() {
  logger.info('Video result consumer started, waiting for processed video messages...');

  await consumeVideoResults(async (payload) => {
    try {
      logger.info(`Received video.processed message:`, JSON.stringify(payload, null, 2));

      if (payload.type !== 'video.processed') {
        logger.warn('Skipping non-video.processed message');
        return;
      }

      const { subtabId, masterManifest } = payload;

      if (!subtabId) {
        logger.error('No subtabId in video.processed message, cannot update subtab');
        return;
      }

      if (!masterManifest) {
        logger.error('No masterManifest in video.processed message');
        return;
      }

      // Update the subtab with the processed video URL
      await prisma.subtab.update({
        where: { subtab_id: subtabId },
        data: {
          videoUrl: masterManifest,
          videoProcessingStatus: 'COMPLETED',
        },
      });

      logger.info(`✅ Updated subtab ${subtabId} with video URL: ${masterManifest}`);
    } catch (error) {
      logger.error(`Failed to process video.processed message: ${error.message}`, error);
    }
  });
}

module.exports = { startConsumer };
