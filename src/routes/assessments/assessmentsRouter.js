// routes/assessments.js
const express = require("express");
const assessmentsRouter = express.Router();
const isAdmin = require("../../middlewares/isAdmin");
const isAuthenticated = require("../../middlewares/isAuthenticated");

// Controllers
const createAssessment = require("./controllers/createAssessment.controller");
const getAssessments = require("./controllers/getAssessments.controller");
const updateAssessment = require("./controllers/updateAssessment.controller");
const deleteAssessment = require("./controllers/deleteAssessment.controller");
const completeAssessment = require("./controllers/completeAssessments.controller");
const getAssessmentAnswers = require("./controllers/getAssessmentAnswers.controller");

// Answer controllerr
const submitAnswer = require("./controllers/submitAnswer.controller");

// ====================== Routes ======================

// Admin-only
assessmentsRouter.post("/create", isAdmin, createAssessment);
assessmentsRouter.patch("/update", isAdmin, updateAssessment);
assessmentsRouter.delete("/delete", isAdmin, deleteAssessment);

// Get assessments (tabId OR subtabId query param)
assessmentsRouter.get("/", isAuthenticated, getAssessments);

// User actions
assessmentsRouter.post("/submit-answer", isAuthenticated, submitAnswer);
assessmentsRouter.post("/complete", isAuthenticated, completeAssessment);
assessmentsRouter.get("/answers", isAuthenticated, getAssessmentAnswers);

module.exports = assessmentsRouter;
