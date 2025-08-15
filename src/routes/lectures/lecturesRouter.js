const express = require('express');
const router = express.Router();
const tusServer = require('../../service/tusServer');

// Mount tusServer as middleware
// lecturesRoutes.js
router.all('/files/*', (req, res) => {
  tusServer.handle(req, res);
});
router.all('/files', (req, res) => {
  tusServer.handle(req, res);
});
router.all('/', (req, res) => {
  res.status(200).json({ message: 'Welcome to the Lectures API' })
  });

module.exports = router;