const path = require("path");
const { Server } = require("@tus/server");
const { FileStore } = require("@tus/file-store");
const fs = require("fs/promises");
const logger = require("./logger");

const uploadDir = path.join(__dirname, "../../uploads/tus-temp");
fs.mkdir(uploadDir, { recursive: true }).catch(err =>
  logger.error("Failed to create tus temp dir", err)
);

const tusServer = new Server({
  path: "/api/lecture/files",
  datastore: new FileStore({ directory: uploadDir }),
});

module.exports = { tusServer, uploadDir };
