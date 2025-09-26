// routes/assessments.js
const express = require("express");
const assessmentsRouter = express.Router();
const isAdmin = require("../../middlewares/isAdmin");
const isAuthenticated = require("../../middlewares/isAuthenticated");

// Time management middlewares
const {
  checkAssessmentAccess,
  checkActiveSession,
  preventMultipleSessions
} = require("../../middlewares/assessmentTimeMiddleware");

// Controllers
const createAssessment = require("./controllers/createAssessment.controller");
const getAssessments = require("./controllers/getAssessments.controller");
const updateAssessment = require("./controllers/updateAssessment.controller");
const deleteAssessment = require("./controllers/deleteAssessment.controller");
const completeAssessment = require("./controllers/completeAssessments.controller");

// New session-based controllers
const startAssessment = require("./controllers/startAssessment.controller");
const getAssessmentSession = require("./controllers/getAssessmentSession.controller");
const saveAnswer = require("./controllers/saveAnswer.controller");
const submitAssessment = require("./controllers/submitAssessment.controller");
const adminExpireSession = require("./controllers/adminExpireSession.controller");

// Results controller
const getAssessmentResults = require("./controllers/getAssessmentResults.controller");

// Legacy answer controller (deprecated)
const submitAnswer = require("./controllers/submitAnswer.controller");

// ====================== Routes ======================

// Admin-only
assessmentsRouter.post("/create", isAdmin, createAssessment);
assessmentsRouter.patch("/:assessmentId", isAdmin, updateAssessment);
assessmentsRouter.delete("/delete", isAdmin, deleteAssessment);
assessmentsRouter.post("/admin/expire-session", isAdmin, adminExpireSession);

// Get assessments (tabId OR subtabId query param)
assessmentsRouter.get("/", isAuthenticated, getAssessments);

// ====================== New Session-Based Assessment Flow ======================

// Start assessment session (with time validation)
assessmentsRouter.post("/start",
  isAuthenticated,
  checkAssessmentAccess,
  preventMultipleSessions,
  startAssessment
);

// Get current session status
assessmentsRouter.get("/session",
  isAuthenticated,
  getAssessmentSession
);

// Save answer during assessment (with session validation)
assessmentsRouter.post("/save-answer",
  isAuthenticated,
  checkActiveSession,
  saveAnswer
);

// Submit assessment for final marking (with session validation)
assessmentsRouter.post("/submit",
  isAuthenticated,
  checkActiveSession,
  submitAssessment
);

// Get assessment results (role-based access)
assessmentsRouter.get("/results", isAuthenticated, getAssessmentResults);

// ====================== LEGACY ROUTES (TEST ASSESSMENTS ONLY) ======================

// User actions (legacy - TEST assessments only)
assessmentsRouter.post("/submit-answer", isAuthenticated, submitAnswer);
assessmentsRouter.post("/complete", isAuthenticated, completeAssessment);

module.exports = assessmentsRouter;
