const path = require('path');

/**
 * Returns a safe date string for file naming.
 */
function getSafeDateString() {
  return new Date().toISOString().replace(/:/g, '-');
}

/**
 * Generate a video filename with quality and date.
 */
function generateVideoFilename(originalName, quality) {
  const ext = path.extname(originalName); // includes dot (e.g., '.mp4')
  const dateStr = getSafeDateString();
  return `${quality}_${dateStr}${ext}`;
}

/**
 * Generate an image filename with date.
 */
function generateImageFilename(originalName) {
  const ext = path.extname(originalName);
  const dateStr = getSafeDateString();
  return `${dateStr}${ext}`;
}

/**
 * Generate an attachment filename with type and date.
 */
function generateAttachmentFilename(originalName, attachmentType) {
  const ext = path.extname(originalName);
  const dateStr = getSafeDateString();
  return `${attachmentType}_${dateStr}${ext}`;
}

module.exports = {
  generateVideoFilename,
  generateImageFilename,
  generateAttachmentFilename
};
