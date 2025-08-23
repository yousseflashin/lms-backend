const express = require("express");
const paymentTransactions = express.Router();

const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");
const isAuthenticated = require("../../middlewares/isAuthenticated");
const isAdmin = require("../../middlewares/isAdmin");

const checkoutOrder = require("./controllers/checkoutOrder.controller");
const checkoutSummary = require("./controllers/checkoutSummary.controller");
const approveOrder = require("./controllers/approveOrder.controller");
const listOrders = require("./controllers/listOrders.controller");


paymentTransactions.post("/checkout",isAuthenticated, uploadHandling(upload.single("receipts")), checkoutOrder);
paymentTransactions.get("/summary", isAuthenticated, checkoutSummary);
paymentTransactions.patch("/update-status", isAdmin, approveOrder);
paymentTransactions.get("/list", isAdmin, listOrders);

module.exports = paymentTransactions;
