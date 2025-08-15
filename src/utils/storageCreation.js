const path = require('path');
const fs = require('fs/promises');

// Environment-based base directory (fallback to ./uploads)
const BASE_UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads');

// Combined folder structure
const FOLDER_STRUCTURE = {
  videoAttachment: {
    base: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureDir'],
    videos: {
      raw: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureDir', 'videos', 'raw'],
      hls: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureDir', 'videos', 'hls']
    },
    attachments: {
      pdf: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureDir', 'attachments', 'pdf'],
      slides: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureDir', 'attachments', 'slides'],
      assignments: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureDir', 'attachments', 'assignments'],
      quizzes: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureDir', 'attachments', 'quizzes']
    }
  },
  images: {
    recits: ['images', 'recits', ':userId'],
    users: ['images', 'users', ':userId'],
    lecture: ['images', 'lecturepreview']
  }
};

/**
 * Sanitizes folder/file names to prevent invalid characters or path traversal.
 */
function sanitizeName(name) {
  return String(name || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
}

/**
 * Ensures a directory exists; creates it if missing.
 */
async function ensureDir(dirPath) {
  try {
    await fs.access(dirPath);
  } catch {
    console.log(`Creating missing directory: ${dirPath}`);
    await fs.mkdir(dirPath, { recursive: true });
  }
}

/**
 * Builds a path from a template array and replaces parameters.
 */
function buildPath(parts, params = {}) {
  return path.join(
    BASE_UPLOAD_DIR,
    ...parts.map(p => p.startsWith(':') ? sanitizeName(params[p.slice(1)]) : p)
  );
}

/**
 * Returns a path and ensures the directory exists.
 */
async function getAndEnsureFolder(parts, params) {
  const fullPath = buildPath(parts, params);
  await ensureDir(fullPath);
  return fullPath;
}

/*
 * Get raw video folder
 */
async function getVideoRawFolder({ yearTitle, courseTitle, lectureNumber }) {
  return getAndEnsureFolder(FOLDER_STRUCTURE.videoAttachment.videos.raw, {
    yearTitle,
    courseTitle,
    lectureDir: 'lecture' + sanitizeName(lectureNumber)
  });
}

/**
 * Get HLS video folder
 */
async function getVideoHlsFolder({ yearTitle, courseTitle, lectureNumber }) {
  return getAndEnsureFolder(FOLDER_STRUCTURE.videoAttachment.videos.hls, {
    yearTitle,
    courseTitle,
    lectureDir: 'lecture' + sanitizeName(lectureNumber)
  });
}

/**
 * Get attachment folder by type (pdf, slides, assignments, quizzes)
 */
async function getAttachmentFolder(type, { yearTitle, courseTitle, lectureNumber }) {
  if (!FOLDER_STRUCTURE.videoAttachment.attachments[type]) {
    throw new Error(`Invalid attachment type: ${type}`);
  }
  return getAndEnsureFolder(FOLDER_STRUCTURE.videoAttachment.attachments[type], {
    yearTitle,
    courseTitle,
    lectureDir: 'lecture' + sanitizeName(lectureNumber)
  });
}

/**
 * Get image folder with userId support
 */
async function getImageFolder(type, userId) {
  if (!FOLDER_STRUCTURE.images[type]) {
    throw new Error(`Invalid image folder type: ${type}`);
  }
  return getAndEnsureFolder(FOLDER_STRUCTURE.images[type], { userId });
}

module.exports = {
  BASE_UPLOAD_DIR,
  sanitizeName,
  ensureDir,
  getVideoRawFolder,
  getVideoHlsFolder,
  getAttachmentFolder,
  getImageFolder
};
