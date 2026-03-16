const Booking = require('../models/Booking');
const ParkingSlot = require('../models/ParkingSlot');

exports.createBooking = async (req, res) => {
  try {
    const { slotId, startTime, endTime, amount } = req.body;
    if (!slotId) return res.status(400).json({ message: 'slotId required' });
    const slot = await ParkingSlot.findById(slotId);
    if (!slot) return res.status(404).json({ message: 'Slot not found' });
    if (slot.status !== 'available') return res.status(400).json({ message: 'Slot not available' });

    const booking = await Booking.create({
      user: req.user._id,
      slot: slotId,
      startTime,
      endTime,
      amount: amount || 10
    });
    slot.status = 'booked';
    slot.lastBookedAt = new Date();
    await slot.save();

    res.status(201).json(booking);
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: err.message });
  }
};

exports.payBooking = async (req, res) => {
  try {
    const { paymentMethod = 'card', amount } = req.body;
    const booking = await Booking.findById(req.params.id).populate('slot');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (booking.paymentStatus === 'paid') return res.json(booking);

    booking.paymentStatus = 'paid';
    booking.paymentMethod = paymentMethod;
    if (amount) booking.amount = amount;
    await booking.save();

    res.json(booking);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('slot');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    booking.status = 'cancelled';
    booking.endTime = new Date();
    await booking.save();

    if (booking.slot) {
      booking.slot.status = 'available';
      await booking.slot.save();
    }

    res.json({ message: 'Booking cancelled' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getMyBookings = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('slot')
    .sort({ createdAt: -1 });
  res.json(bookings);
};

exports.getAllBookings = async (_req, res) => {
  const bookings = await Booking.find().populate('slot user').sort({ createdAt: -1 });
  res.json(bookings);
};
