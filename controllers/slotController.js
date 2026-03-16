const ParkingSlot = require('../models/ParkingSlot');

exports.getSlots = async (_req, res) => {
  const slots = await ParkingSlot.find().sort({ name: 1 });
  res.json(slots);
};

exports.getAvailable = async (_req, res) => {
  const slots = await ParkingSlot.find({ status: 'available' }).sort({ name: 1 });
  res.json(slots);
};

exports.createSlot = async (req, res) => {
  try {
    const { name, level, vehicleType, location } = req.body;
    if (!name) return res.status(400).json({ message: 'Name required' });
    const slot = await ParkingSlot.create({ name, level, vehicleType, location });
    res.status(201).json(slot);
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: err.message });
  }
};

exports.updateSlot = async (req, res) => {
  try {
    const slot = await ParkingSlot.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!slot) return res.status(404).json({ message: 'Not found' });
    res.json(slot);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteSlot = async (req, res) => {
  try {
    const slot = await ParkingSlot.findByIdAndDelete(req.params.id);
    if (!slot) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
