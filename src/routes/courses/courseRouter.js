const express = require("express");
const courseRouter = express.Router();

const isAdmin = require("../../middlewares/isAdmin");


const createYear = require("./controllers/createCourse.controller");
const deleteYear = require("./controllers/deleteCourse.controller");
const getAllYears = require("./controllers/getAllCourses.controller");
const updateYear = require("./controllers/updateCourse.controller");

// // Auth routes
courseRouter.post("/create-ed-course",isAdmin, createYear);
courseRouter.delete("/delete-ed-course",isAdmin, deleteYear);
courseRouter.get("/ed-courses", getAllYears);
courseRouter.patch("/update-ed-course",isAdmin, updateYear);

module.exports = courseRouter;
