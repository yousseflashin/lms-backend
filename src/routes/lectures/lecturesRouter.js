const express = require('express');
const lectureRouter = express.Router();
const tusServer = require('../../service/tusServer');
const isAdmin = require("../../middlewares/isAdmin");
const isAuthenticated = require('../../middlewares/isAuthenticated');

const createLecture =require('./controllers/createLecture.controller');
const listLectures = require('./controllers/getLecture.controller');
const deleteLecture = require('./controllers/deleteLecture.controller');
const updateLecture = require('./controllers/updateLecture.controller');
const listEnrollments = require('./controllers/enrollmentLectrue.controller');

lectureRouter.post('/create',isAdmin, createLecture);
lectureRouter.get('/', listLectures);
lectureRouter.delete('/:id',isAdmin, deleteLecture);
lectureRouter.patch('/:id',isAdmin, updateLecture);
lectureRouter.get('/list-enrollments', isAuthenticated, listEnrollments);

lectureRouter.all('/files/*', (req, res) => {
  tusServer.handle(req, res);
});
lectureRouter.all('/files',(req, res) => {
  tusServer.handle(req, res);
});

module.exports = lectureRouter;