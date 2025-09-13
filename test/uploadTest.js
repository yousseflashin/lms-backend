const tus = require("tus-js-client");
const fs = require("fs");
const path = require("path");

// Change this to the actual path of your local test video file
const filePath = path.resolve(__dirname, "docs.yml - lms-chemistry [WSL_ Ubuntu-22.04] - Visual Studio Code 2025-09-13 01-43-04.mp4");

const fileStats = fs.statSync(filePath);

const file = fs.createReadStream(filePath);

const upload = new tus.Upload(file, {
  endpoint: "http://127.0.0.1:3001/api/lecture/files", // replace with your tus upload URL
  chunkSize: 50 * 1024 * 1024,
  metadata: {
    filename: "docs.yml - lms-chemistry [WSL_ Ubuntu-22.04] - Visual Studio Code 2025-09-13 01-43-04.mp4",
    userId: "9fea4691-0ae7-4340-b7a3-45ace1e51338",
    subtab_id: "33a1a3a6-de1b-4b2d-9f24-50f0e98fc50e",
  },
  onError(error) {
    console.log("Upload failed:", error);
  },
  onProgress(bytesUploaded, bytesTotal) {
    const percentage = ((bytesUploaded / bytesTotal) * 100).toFixed(2);
    console.log(`${bytesUploaded}/${bytesTotal} bytes uploaded (${percentage}%)`);
  },
  onSuccess() {
    console.log("Upload finished:", upload.url);
  },
});

upload.start();
