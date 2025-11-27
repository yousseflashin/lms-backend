const multer = require("multer");
const path = require("path");
const { ensureDir } = require("../utils/storageCreation"); // your folder logic
const { generateImageFilename } = require("../utils/fileNamingUtils"); // your naming logic

const storage = multer.diskStorage({
  filename: function (req, file, cb) {
    try {
      const filename = generateImageFilename(file.originalname);
      cb(null, filename);
    } catch (err) {
      cb(err);
    }
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    // Images
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/jpg",

    // Documents
    "application/pdf",

    // Word
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

    // PowerPoint
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new multer.MulterError("INVALID_FILE_TYPE");
    error.message = "Invalid file type. Only images, PDF, Word, and PowerPoint are allowed.";
    cb(error);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  },
});

module.exports = upload;
