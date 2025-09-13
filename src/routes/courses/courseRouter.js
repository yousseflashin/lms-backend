const express = require("express");
const courseRouter = express.Router();

const isAdmin = require("../../middlewares/isAdmin");


const createCourse = require("./controllers/createCourse.controller");
const deleteCourse = require("./controllers/deleteCourse.controller");
const getAllCourses = require("./controllers/getAllCourses.controller");
const updateCourse = require("./controllers/updateCourse.controller");

// // Auth routes
courseRouter.post("/create-ed-course", isAdmin, createCourse);
courseRouter.delete("/delete-ed-course/:id", isAdmin, deleteCourse);
courseRouter.get("/ed-courses", getAllCourses);
courseRouter.patch("/update-ed-course/:id", isAdmin, updateCourse);

module.exports = courseRouter;
