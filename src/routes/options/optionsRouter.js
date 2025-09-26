// routes/options/optionsRouter.js
const express = require("express");
const router = express.Router();
const isAdmin = require("../../middlewares/isAdmin");
const isAuthenticated = require("../../middlewares/isAuthenticated");
const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");

// Controllers
const addOption = require("./controllers/addOption.controller");
const getOptions = require("./controllers/getOptions.controller");
const updateOption = require("./controllers/updateOption.controller");
const deleteOption = require("./controllers/deleteOption.controller");
const setCorrectOption = require("./controllers/setCorrectOption.controller");

// ====================== Routes ======================

// Admin-only operations (create, update, delete)
router.post(
  "/add-option",
  isAdmin,
  uploadHandling(upload.single("image")),
  addOption
);
router.post("/set-correct", isAdmin, setCorrectOption);
router.patch(
  "/:option_id",
  isAdmin,
  uploadHandling(upload.single("image")),
  updateOption
);
router.delete("/:option_id", isAdmin, deleteOption);

// Read operations (authenticated users)
router.get("/", isAuthenticated, getOptions);
router.get("/:option_id", isAuthenticated, getOptions); // Same controller, handles ID parameter

module.exports = router;