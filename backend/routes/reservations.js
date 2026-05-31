const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/reservationController');
const authMW   = require('../middleware/auth');

router.use(authMW); // all reservation routes require JWT

router.get('/user/reservations',  ctrl.getUserReservations);
router.post('/',                  ctrl.create);
router.delete('/:id',             ctrl.cancel);
module.exports = router;
