const express = require('express');
const tabRouter = express.Router();
const isAdmin = require("../../middlewares/isAdmin");
const isAuthenticated = require('../../middlewares/isAuthenticated');

const createLecture = require('./controllers/createTabs.controller');
const listLectures = require('./controllers/getTabs.controller');
const deleteLecture = require('./controllers/deleteTabs.controller');
const updateLecture = require('./controllers/updateTabs.controller');

tabRouter.post('/create', isAdmin, createLecture);
tabRouter.get('/', listLectures);
tabRouter.delete('/:tabId', isAdmin, deleteLecture);
tabRouter.patch('/:tabId', isAdmin, updateLecture);


module.exports = tabRouter;