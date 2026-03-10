const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    level: { type: String, default: 'Ground' },
    status: { type: String, enum: ['available', 'booked', 'blocked'], default: 'available' },
    lastBookedAt: { type: Date }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ParkingSlot', slotSchema);
