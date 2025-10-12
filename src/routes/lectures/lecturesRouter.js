const express = require('express');
const lectureRouter = express.Router();
const tusServer = require('../../service/tusServer');
const isAdmin = require("../../middlewares/isAdmin");
const isAuthenticated = require('../../middlewares/isAuthenticated');
const upload = require("../../configs/imagesUpload");
const uploadHandling = require("../../middlewares/uploadHandling");
const createLecture = require('./controllers/createLecture.controller');
const listLectures = require('./controllers/getLecture.controller');
const deleteLecture = require('./controllers/deleteLecture.controller');
const updateLecture = require('./controllers/updateLecture.controller');
const listEnrollments = require('./controllers/enrollmentLectrue.controller');
const markCompleteController = require('./controllers/markComplete.controller');
const updateLimitController = require('./controllers/updateLimit.controller');

// Mark lecture as complete
lectureRouter.post('/mark-complete', isAdmin, markCompleteController);
lectureRouter.post('/update-limit', isAdmin, updateLimitController);
lectureRouter.post('/create', isAdmin, uploadHandling(upload.single("cover_photo")), createLecture);
lectureRouter.get('/', listLectures);
lectureRouter.delete('/:id', isAdmin, deleteLecture);
lectureRouter.patch('/:id', isAdmin, uploadHandling(upload.single("cover_photo")), updateLecture);
lectureRouter.get('/list-enrollments', isAuthenticated, listEnrollments);

lectureRouter.all('/files/*', (req, res) => {
  tusServer.handle(req, res);
});
lectureRouter.all('/files', (req, res) => {
  tusServer.handle(req, res);
});

module.exports = lectureRouter;