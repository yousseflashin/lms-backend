const express = require("express");
const mainRouter = express.Router();

const endpoints = require("./endpoints.js");
const auth = require("../routes/auth/authRouter.js");
const lecturesRoutes = require('../routes/lectures/lecturesRouter.js');
const chapter = require("../routes/chapters/chapterRouter.js");
const course = require("../routes/courses/courseRouter.js");
const year = require("../routes/educationalYears/yearRouter.js");
const cart = require("../routes/cart/cartRouter.js");
const paymentTransactions = require("../routes/paymentTransactions/paymentTransactionsRouter.js");
const users = require("../routes/users/usersRouter.js");
const tabRouter = require("../routes/tabs/tabsRouter.js");
const subtabRouter = require("../routes/subtabs/subtabsRouter.js");
const assessmentsRouter = require("../routes/assessments/assessmentsRouter.js");
const questionRouter = require("../routes/questions/questionRouter.js");
const optionsRouter = require("../routes/options/optionsRouter.js");

mainRouter.use(endpoints.ASSESSMENT, assessmentsRouter);
mainRouter.use(endpoints.QUESTION, questionRouter);
mainRouter.use(endpoints.OPTION, optionsRouter);
mainRouter.use(endpoints.AUTH, auth);
mainRouter.use(endpoints.LECTURE, lecturesRoutes);
mainRouter.use(endpoints.CHAPTER, chapter);
mainRouter.use(endpoints.COURSE, course);
mainRouter.use(endpoints.YEAR, year);
mainRouter.use(endpoints.TAB, tabRouter);
mainRouter.use(endpoints.SUBTAB, subtabRouter);
mainRouter.use(endpoints.CART, cart);
mainRouter.use(endpoints.PAYMENTTRANSACTIONS, paymentTransactions);
mainRouter.use(endpoints.USERS, users);


module.exports = mainRouter;
