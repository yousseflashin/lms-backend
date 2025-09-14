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
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new multer.MulterError("INVALID_FILE_TYPE");
    error.message = "Invalid file type. Only JPG, PNG, and WEBP are allowed.";
    cb(error);
  }
};

const upload = multer({ storage, fileFilter });

module.exports = upload;
