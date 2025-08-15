const express = require("express");
const authRouter = express.Router();

const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");

const registerController = require("./controllers/register.controller");
const loginController = require("./controllers/login.controller");


// // Auth routes
authRouter.post("/register", uploadHandling(upload.single("avatar")), registerController);
authRouter.post("/login", loginController);


module.exports = authRouter;
