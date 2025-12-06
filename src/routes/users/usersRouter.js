const express = require("express");
const userRouter = express.Router();

const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");
const isAdmin = require("../../middlewares/isAdmin");
const isAuthenticated = require("../../middlewares/isAuthenticated");
const getMe = require("./controllers/getMe.controller");
const listUsers = require("./controllers/listUsers.controller");
const changeUserRoleController = require("./controllers/changeUserRole.controller");
const updateMeController = require("./controllers/updateme.controller");
const softDeleteUser = require("./controllers/softDeleteUser.controller");
const adminChangePassword = require("./controllers/adminChangePassword.controller");
const adminChangeUserYear = require("./controllers/adminChangeUserYear.controller");

userRouter.get("/me", isAuthenticated, getMe);
userRouter.get("/list", isAdmin, listUsers);
userRouter.patch("/update-me", isAuthenticated, uploadHandling(upload.single("image")), updateMeController);
userRouter.patch("/update-user-role", isAdmin, changeUserRoleController);
userRouter.patch("/admin-change-password", isAdmin, adminChangePassword);
userRouter.patch("/admin-change-year", isAdmin, adminChangeUserYear);
userRouter.delete("/soft-delete", isAdmin, softDeleteUser);



module.exports = userRouter;
