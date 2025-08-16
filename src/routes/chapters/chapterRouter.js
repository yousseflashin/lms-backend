const express = require("express");
const courseRouter = express.Router();

const isAdmin = require("../../middlewares/isAdmin");

const createChapter = require("./controllers/createChapter.controller");
const deleteChapter = require("./controllers/deleteChapter.controller");
const getAllChapters = require("./controllers/getAllChapters.controller");
const updateChapter = require("./controllers/updateChapter.controller");

// // Auth routes
courseRouter.post("/create-ed-chapter",isAdmin, createChapter);
courseRouter.delete("/delete-ed-chapter", isAdmin,deleteChapter);
courseRouter.get("/ed-chapters",getAllChapters);
courseRouter.patch("/update-ed-chapter",isAdmin, updateChapter);

module.exports = courseRouter;
