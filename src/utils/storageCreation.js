const path = require('path');
const fs = require('fs/promises');

// Environment-based base directory (fallback to ./uploads)
const BASE_UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads');

// Combined folder structure
const FOLDER_STRUCTURE = {
  videoAttachment: {
    base: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureTitle', ':lectureId'],
    videos: {
      raw: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureTitle', ':lectureId', ':tabTitle', ':subTabTitle', 'videos', 'raw'],
      hls: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureTitle', ':lectureId', ':tabTitle', ':subTabTitle', 'videos', 'hls']
    },
    attachments: {
      pdf: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureTitle', ':lectureId', ':tabTitle', ':subTabTitle', 'attachments', 'pdf'],
      slides: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureTitle', ':lectureId', ':tabTitle', ':subTabTitle', 'attachments', 'slides'],
      other: ['video-attachment', ':yearTitle', ':courseTitle', ':lectureTitle', ':lectureId', ':tabTitle', ':subTabTitle', 'attachments', 'other']
    },
  },
  images: {
    receipts: ['images', 'receipts', ':userId'],
    users: ['images', 'users', ':userId'],
    lectureCover: ['images', 'lecturecover', ':lectureTitle', ':lectureId', 'cover'],
    chapterCover: ['images', 'chaptercover', ':chapterTitle', ':chapterId', 'cover'],
    question: ['images', ':assessmentsId', 'questions', ':questionId'],
    option: ['images', ':assessmentsId', 'questions', ':questionId', 'options', ':optionId'],
  }
};

function sanitizeName(name) {
  return String(name || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
}

async function ensureDir(dirPath) {
  try {
    await fs.access(dirPath);
  } catch {
    console.log(`Creating missing directory: ${dirPath}`);
    await fs.mkdir(dirPath, { recursive: true });
  }
}

function buildPath(parts, params = {}) {
  return path.join(
    BASE_UPLOAD_DIR,
    ...parts.map((p) =>
      p.startsWith(':') ? sanitizeName(params[p.slice(1)]) : p
    )
  );
}

// Centralized return with both absolute & relative
async function getAndEnsureFolder(parts, params) {
  const absolutePath = buildPath(parts, params);
  await ensureDir(absolutePath);

  const relativePath = path.join(
    'uploads',
    path.relative(BASE_UPLOAD_DIR, absolutePath)
  );

  return { absolutePath, relativePath };
}

// Raw video
async function getVideoRawFolder({ yearTitle, courseTitle, lectureTitle, lectureId, tabTitle, subTabTitle }) {
  return getAndEnsureFolder(FOLDER_STRUCTURE.videoAttachment.videos.raw, {
    yearTitle,
    courseTitle,
    lectureTitle,
    lectureId,
    tabTitle,
    subTabTitle
  });
}

// HLS video
async function getVideoHlsFolder({ yearTitle, courseTitle, lectureTitle, lectureId, tabTitle, subTabTitle }) {
  return getAndEnsureFolder(FOLDER_STRUCTURE.videoAttachment.videos.hls, {
    yearTitle,
    courseTitle,
    lectureTitle,
    lectureId,
    tabTitle,
    subTabTitle
  });
}

// Attachments
async function getAttachmentFolder(type, { yearTitle, courseTitle, lectureTitle, lectureId, tabTitle, subTabTitle }) {
  if (!FOLDER_STRUCTURE.videoAttachment.attachments[type]) {
    throw new Error(`Invalid attachment type: ${type}`);
  }
  return getAndEnsureFolder(FOLDER_STRUCTURE.videoAttachment.attachments[type], {
    yearTitle,
    courseTitle,
    lectureTitle,
    lectureId,
    tabTitle,
    subTabTitle
  });
}

// Images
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