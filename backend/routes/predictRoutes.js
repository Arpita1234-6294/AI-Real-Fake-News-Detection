const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const os = require('os');

const pythonCmd = os.platform() === 'win32' ? 'python' : 'python3';
const Analysis = require('../models/Analysis');
const History = require('../models/History');
const mlService = require('../services/mlService');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/analyze', authMiddleware, async (req, res) => {
  const { newsText } = req.body;

  if (!newsText || typeof newsText !== 'string' || !newsText.trim()) {
    return res.status(400).json({ message: 'newsText is required' });
  }

  const trimmedText = newsText.trim();
  const userId = req.user._id || req.user.id;

  // Handler using mlService (with automatic fallback)
  const runServicePrediction = async () => {
    try {
      const mlResult = await mlService.predictNews(trimmedText);

      // Save to Analysis and History
      const analysisRecord = await Analysis.create({
        userId,
        newsText: trimmedText,
        prediction: mlResult.prediction,
        confidenceScore: mlResult.confidenceScore,
        explanation: mlResult.explanation,
      });

      const explanationWords = (mlResult.explanation && Array.isArray(mlResult.explanation.influentialTokens))
        ? mlResult.explanation.influentialTokens.map((t) => t.word)
        : [];

      return res.status(200).json({
        prediction: analysisRecord.prediction,
        confidenceScore: analysisRecord.confidenceScore,
        explanation: explanationWords,
        historyId: analysisRecord._id,
      });
    } catch (err) {
      return res.status(500).json({ message: 'Prediction failed', error: err.message });
    }
  };

  const scriptPath = path.join(__dirname, '../../ml-model/predict_api.py');

  try {
    const python = spawn(pythonCmd, [scriptPath, trimmedText]);

    let output = '';
    let errorOutput = '';

    python.stdout.on('data', (data) => {
      output += data.toString();
    });

    python.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    python.on('error', () => {
      // Python binary not found or failed to spawn; fall back to mlService
      runServicePrediction();
    });

    python.on('close', async (code) => {
      if (code !== 0) {
        // Fall back to mlService
        return runServicePrediction();
      }

      try {
        const result = JSON.parse(output.trim());

        const normalizedPrediction =
          result.prediction.trim().charAt(0).toUpperCase() +
          result.prediction.trim().slice(1).toLowerCase();

        const record = new History({
          userId,
          newsText: trimmedText,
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
        runServicePrediction();
      }
    });
  } catch (e) {
    runServicePrediction();
  }
});

module.exports = router;
