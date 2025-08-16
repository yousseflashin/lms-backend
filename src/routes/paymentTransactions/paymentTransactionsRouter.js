const express = require("express");
const paymentTransactions = express.Router();

const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");
const isAdmin = require("../../middlewares/isAdmin");

const checkoutOrder = require("./controllers/checkoutOrder.controller");
const checkoutSummary = require("./controllers/checkoutSummary.controller");



paymentTransactions.post("/checkout",isAdmin, uploadHandling(upload.single("receipts")), checkoutOrder);
paymentTransactions.get("/summary", isAdmin,checkoutSummary);

module.exports = paymentTransactions;
