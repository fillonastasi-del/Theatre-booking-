// routes/shows.js
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/showController');
router.get('/',    ctrl.getAll);
router.get('/:id', ctrl.getOne);
module.exports = router;
