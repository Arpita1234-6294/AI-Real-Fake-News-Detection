const express = require('express');
const Analysis = require('../models/Analysis');
const History = require('../models/History');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authMiddleware, async (req, res) => {
  const { newsText, prediction, confidenceScore, explanation } = req.body;

  try {
    const userId = req.user._id || req.user.id;
    const record = new History({
      userId,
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
    const userId = req.user._id || req.user.id;
    const analyses = await Analysis.find({ userId }).sort({ createdAt: -1 }).lean();
    if (analyses.length > 0) {
      const formatted = analyses.map((item) => ({
        _id: item._id,
        newsText: item.newsText,
        prediction: item.prediction,
        confidenceScore: item.confidenceScore,
        explanation: (item.explanation && Array.isArray(item.explanation.influentialTokens))
          ? item.explanation.influentialTokens.map((t) => t.word)
          : Array.isArray(item.explanation)
          ? item.explanation
          : [],
        createdAt: item.createdAt,
      }));
      return res.status(200).json(formatted);
    }

    const history = await History.find({ userId }).sort({ createdAt: -1 });
    res.status(200).json(history);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const deletedAnalysis = await Analysis.findOneAndDelete({ _id: req.params.id, userId });
    if (deletedAnalysis) {
      return res.status(200).json({ message: 'Record deleted successfully' });
    }
    const record = await History.findOneAndDelete({ _id: req.params.id, userId });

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
    const userId = req.user._id || req.user.id;

    const totalAnalyses = await Analysis.countDocuments({ userId });
    const realCount = await Analysis.countDocuments({ userId, prediction: { $regex: /real/i } });
    const fakeCount = await Analysis.countDocuments({ userId, prediction: { $regex: /fake/i } });

    res.status(200).json({ totalAnalyses, realCount, fakeCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
