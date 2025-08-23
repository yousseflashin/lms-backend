const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const logger = require('../configs/logger');
const { LOCK_NAME } = require('../configs/transcoding');
const { ensureDir } = require('./storageCreation');

function lockPath(dir) {
  return path.join(dir, LOCK_NAME);
}

async function acquireLock(dir) {
  await ensureDir(dir);
  const lp = lockPath(dir);
  if (fsSync.existsSync(lp)) {
    try {
      const stat = await fs.stat(lp);
      const ageMs = Date.now() - stat.mtimeMs;
      if (ageMs < 6 * 60 * 60 * 1000) {
        logger.warn(`Lock present for ${dir}, skipping start.`);
        return false;
      }
      logger.warn(`Stale lock detected for ${dir}, removing.`);
      await fs.unlink(lp);
    } catch {}
  }
  await fs.writeFile(lp, String(process.pid));
  return true;
}

async function releaseLock(dir) {
  const lp = lockPath(dir);
  if (fsSync.existsSync(lp)) {
    try { await fs.unlink(lp); } catch {}
  }
}

module.exports = { acquireLock, releaseLock };
