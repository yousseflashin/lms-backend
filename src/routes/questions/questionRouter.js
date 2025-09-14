const express = require('express');
const questionsRouter = express.Router();
const isAdmin = require("../../middlewares/isAdmin");
const isAuthenticated = require("../../middlewares/isAuthenticated");
const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");

// Controllers
const createQuestion = require("./controllers/createQuestion.controller");
const getQuestions = require("./controllers/getQuestions.controller");
const updateQuestion = require("./controllers/updateQuestion.controller");
const deleteQuestion = require("./controllers/deleteQuestion.controller");

questionsRouter.post(
  "/create",
  isAdmin,
  uploadHandling(upload.single("image")),
  createQuestion
);
questionsRouter.get("/:assessmentId", isAuthenticated, getQuestions);
questionsRouter.patch(
  "/:questionId",
  isAdmin,
  uploadHandling(upload.single("image")),
  updateQuestion
);
questionsRouter.delete("/:questionId", isAdmin, deleteQuestion);

module.exports = questionsRouter;
