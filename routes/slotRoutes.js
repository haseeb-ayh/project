const express = require('express');
const router = express.Router();
const { auth, requireRole } = require('../middleware/auth');
const {
  getSlots,
  getAvailable,
  createSlot,
  updateSlot,
  deleteSlot
} = require('../controllers/slotController');

router.get('/', getSlots);
router.get('/available', getAvailable);
router.post('/', auth, requireRole('admin'), createSlot);
router.patch('/:id', auth, requireRole('admin'), updateSlot);
router.delete('/:id', auth, requireRole('admin'), deleteSlot);

module.exports = router;
