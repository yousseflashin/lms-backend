const express = require("express");
const chapterRouter = express.Router();

const isAdmin = require("../../middlewares/isAdmin");

const createChapter = require("./controllers/createChapter.controller");
const deleteChapter = require("./controllers/deleteChapter.controller");
const getAllChapters = require("./controllers/getAllChapters.controller");
const updateChapter = require("./controllers/updateChapter.controller");

// // Auth routes
chapterRouter.post("/create-ed-chapter", isAdmin, createChapter);
chapterRouter.delete("/delete-ed-chapter", isAdmin, deleteChapter);
chapterRouter.get("/ed-chapters", getAllChapters);
chapterRouter.patch("/update-ed-chapter", isAdmin, updateChapter);

module.exports = chapterRouter;
