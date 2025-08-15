const multer = require("multer");
const path = require("path");
const { ensureDir } = require("../utils/storageCreation"); // your folder logic
const { generateImageFilename } = require("../utils/fileNamingUtils"); // your naming logic

const storage = multer.diskStorage({
  destination: async function (req, file, cb) {
    try {
      const BASE_UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads');
      // Example: type could be 'users', 'recits', or 'lecture'
      // const type = req.body.type || "users";
      // const userId = req.body.userId; // must be passed in request
      // const folderPath = await getImageFolder(type, userId);
      await ensureDir(path.join(BASE_UPLOAD_DIR, "image-temp"));
      cb(null, path.join(BASE_UPLOAD_DIR, "image-temp"));
    } catch (err) {
      cb(err);
    }
  },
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
