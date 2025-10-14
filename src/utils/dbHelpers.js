const prisma = require('../configs/prismaClient');
const logger = require('../configs/logger');

async function markSubtabReady(subtab_id, masterUrl, durationSec) {
  try {
    await prisma.subtab.update({
      where: { subtab_id },
      data: { videoProcessingStatus: 'READY'},
    });
    logger.info(`[DB] Subtab ${subtab_id} marked ready.`);
  } catch (e) {
    logger.error(`[DB] Failed to update Subtab ${subtab_id}: ${e.message}`);
  }
}

async function markSubtabDone(subtab_id) {
  try {
    await prisma.subtab.update({
      where: { subtab_id   },
      data: { videoProcessingStatus: 'COMPLETED' },
    });
    logger.info(`[DB] Subtab ${subtab_id} marked COMPLETED.`);
  } catch (e) {
    logger.error(`[DB] Failed to finalize Subtab ${subtab_id}: ${e.message}`);
  }
}

module.exports = { markSubtabReady, markSubtabDone };
