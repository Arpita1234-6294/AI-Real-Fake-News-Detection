const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const os = require('os');

const pythonCmd = os.platform() === 'win32' ? 'python' : 'python3';
const History = require('../models/History');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/analyze', authMiddleware, async (req, res) => {
  const { newsText } = req.body;

  if (!newsText) {
    return res.status(400).json({ message: 'newsText is required' });
  }

  const scriptPath = path.join(__dirname, '../../ml-model/predict_api.py');

  const python = spawn(pythonCmd, [scriptPath, newsText]);

  let output = '';
  let errorOutput = '';

  python.stdout.on('data', (data) => {
    output += data.toString();
  });

  python.stderr.on('data', (data) => {
    errorOutput += data.toString();
  });

  python.on('close', async (code) => {
    if (code !== 0) {
      return res.status(500).json({ message: 'Prediction script failed', error: errorOutput });
    }

    try {
      const result = JSON.parse(output.trim());

      const normalizedPrediction =
        result.prediction.trim().charAt(0).toUpperCase() +
        result.prediction.trim().slice(1).toLowerCase();

      const record = new History({
        userId: req.user.id,
        newsText,
        prediction: normalizedPrediction,
        confidenceScore: result.confidenceScore,
        explanation: result.explanation,
      });

      await record.save();

      res.status(200).json({
        prediction: normalizedPrediction,
        confidenceScore: result.confidenceScore,
        explanation: result.explanation,
        historyId: record._id,
      });
    } catch (error) {
      res.status(500).json({ message: 'Failed to parse prediction output', error: error.message });
    }
  });
});

module.exports = router;
