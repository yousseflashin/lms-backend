const express = require("express");
const authRouter = express.Router();
const validateRequest = require("../../middlewares/validateRequest");

const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");
const phoneSchema = require("./validators/phoneValidator");
const registerController = require("./controllers/register.controller");
const loginController = require("./controllers/login.controller");


// Auth routes
authRouter.post("/register", uploadHandling(upload.single("avatar")), validateRequest(phoneSchema), registerController);
authRouter.post("/login", loginController);


module.exports = authRouter;
