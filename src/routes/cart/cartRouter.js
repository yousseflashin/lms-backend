const express = require("express");
const cartRouter = express.Router();
const isAuthenticated = require("../../middlewares/isAuthenticated");
const addToCart = require("./controllers/addProduct.controller");
const removeFromCart = require("./controllers/removeProduct.controller");
const viewCart  = require("./controllers/viewCart.controller");


cartRouter.post("/add", isAuthenticated, addToCart);
cartRouter.delete("/remove", isAuthenticated, removeFromCart);
cartRouter.get("/", isAuthenticated, viewCart);

module.exports = cartRouter;
