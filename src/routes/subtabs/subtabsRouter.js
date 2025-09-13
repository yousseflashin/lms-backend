const express = require('express');
const subtabsRouter = express.Router();
const isAdmin = require("../../middlewares/isAdmin");
const isAuthenticated = require('../../middlewares/isAuthenticated');
const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");

const createSubTab = require('./controllers/createSubTab.controller');
const getSubTabs = require('./controllers/getSubTabs.controller');
const deleteSubTab = require('./controllers/deleteSubTab.controller');
const updateSubTab = require('./controllers/updateSubTab.controller');


subtabsRouter.post('/create', isAdmin, createSubTab);
subtabsRouter.get('/', getSubTabs);
subtabsRouter.delete('/:subtabId', isAdmin, deleteSubTab);
subtabsRouter.patch('/:subtabId', isAdmin, uploadHandling(upload.fields([{ name: "attachments", maxCount: 10 }])), updateSubTab);



module.exports = subtabsRouter;