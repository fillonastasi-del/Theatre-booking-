const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/seatController');
router.get('/', ctrl.getByShowtime);
module.exports = router;
