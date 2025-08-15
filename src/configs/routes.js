const express = require("express");
const mainRouter = express.Router();

const endpoints = require("./endpoints.js");
const auth = require("../routes/auth/authRouter.js");
const lecturesRoutes = require('../routes/lectures/lecturesRouter.js');

mainRouter.use(endpoints.AUTH, auth);
mainRouter.use(endpoints.LECTURE, lecturesRoutes);


module.exports = mainRouter;
