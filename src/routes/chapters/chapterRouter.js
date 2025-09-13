const express = require("express");
const chapterRouter = express.Router();

const isAdmin = require("../../middlewares/isAdmin");
const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");
const createChapter = require("./controllers/createChapter.controller");
const deleteChapter = require("./controllers/deleteChapter.controller");
const getAllChapters = require("./controllers/getAllChapters.controller");
const updateChapter = require("./controllers/updateChapter.controller");

// // Auth routes
chapterRouter.post("/create-ed-chapter", isAdmin, uploadHandling(upload.single("cover_photo")), createChapter);
chapterRouter.delete("/delete-ed-chapter/:id", isAdmin, deleteChapter);
chapterRouter.get("/ed-chapters", getAllChapters);
chapterRouter.patch("/update-ed-chapter/:id", isAdmin, uploadHandling(upload.single("cover_photo")), updateChapter);

module.exports = chapterRouter;
