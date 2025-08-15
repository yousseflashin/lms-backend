const tus = require("tus-js-client");
const fs = require("fs");
const path = require("path");

// Change this to the actual path of your local test video file
const filePath = path.resolve(__dirname, "2025-06-11 22-29-15.mkv"); 

const fileStats = fs.statSync(filePath);

const file = fs.createReadStream(filePath);

const upload = new tus.Upload(file, {
  endpoint: "http://127.0.0.1:3001/api/lecture/files", // replace with your tus upload URL
  chunkSize: 50 * 1024 * 1024, 
  metadata: {
    filename: "2025-06-11 22-29-15.mkv",
    type: "video",
    yearTitle: "2023-2024",
    courseTitle: "Math101",
    lectureNumber: "1",
    quality: "1080p",
    date: new Date().toISOString()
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
