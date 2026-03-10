const express = require('express');
const router = express.Router();
const { auth, requireRole } = require('../middleware/auth');
const {
  createBooking,
  cancelBooking,
  getMyBookings,
  getAllBookings
} = require('../controllers/bookingController');

router.post('/', auth, createBooking);
router.get('/me', auth, getMyBookings);
router.get('/', auth, requireRole('admin'), getAllBookings);
router.delete('/:id', auth, cancelBooking);

module.exports = router;
