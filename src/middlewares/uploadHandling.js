const { MulterError } = require("multer");
const logger = require("../configs/logger");

function handleUpload(multerUpload) {
  return function (req, res, next) {
    multerUpload(req, res, function (err) {
      if (err instanceof MulterError) {
        logger.error("MulterError:", err);

        switch (err.code) {
          case "LIMIT_FILE_SIZE":
            return res.status(400).json({ error: "Each file must be ≤ 5MB." });

          case "LIMIT_UNEXPECTED_FILE":
            return res.status(400).json({ error: "Too many files uploaded." });

          case "INVALID_FILE_TYPE":
            return res.status(400).json({ error: "Invalid file type.", message: err.message });

          default:
            return res.status(400).json({ error: err.message || "Upload error." });
        }
      } else if (err) {
        logger.error("Unknown Upload Error:", err);
        return res.status(500).json({ error: "File upload failed." });
      }

      next();
    });
  };
}

module.exports = handleUpload;
