const express = require("express");
const yearRouter = express.Router();

const isAdmin = require("../../middlewares/isAdmin");

const createYear = require("./controllers/createYear.controller");
const deleteYear = require("./controllers/deleteYear.controller");
const getAllYears = require("./controllers/getAllYears.controller");
const updateYear = require("./controllers/updateYear.controller");

// // Auth routes
yearRouter.post("/create-ed-year", isAdmin, createYear);
yearRouter.delete("/delete-ed-year/:id", isAdmin, deleteYear);
yearRouter.get("/ed-years", getAllYears);
yearRouter.patch("/update-ed-year/:id", isAdmin, updateYear);

module.exports = yearRouter;
