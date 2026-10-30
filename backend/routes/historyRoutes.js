const express = require('express');
const History = require('../models/History');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authMiddleware, async (req, res) => {
  const { newsText, prediction, confidenceScore, explanation } = req.body;

  try {
    const record = new History({
      userId: req.user.id,
      newsText,
      prediction,
      confidenceScore,
      explanation,
    });

    await record.save();
    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/', authMiddleware, async (req, res) => {
  try {
    const history = await History.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json(history);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const record = await History.findOneAndDelete({ _id: req.params.id, userId: req.user.id });

    if (!record) {
      return res.status(404).json({ message: 'Record not found' });
    }

    res.status(200).json({ message: 'Record deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const totalAnalyses = await History.countDocuments({ userId });

    const realCount = await History.countDocuments({ userId, prediction: { $regex: /^real$/i } });
    const fakeCount = await History.countDocuments({ userId, prediction: { $regex: /^fake$/i } });

    res.status(200).json({ totalAnalyses, realCount, fakeCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
