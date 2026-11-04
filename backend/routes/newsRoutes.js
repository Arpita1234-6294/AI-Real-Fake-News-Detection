const express = require('express');
const {
  analyzeNews,
  getAnalysisHistory,
  getDashboardStats,
  deleteAnalysis,
} = require('../controllers/newsController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Apply authentication middleware to all news analysis routes
router.use(protect);

/**
 * News Analysis & Verification Endpoints
 */
router.post('/analyze', analyzeNews);
router.get('/history', getAnalysisHistory);
router.get('/stats', getDashboardStats);
router.get('/dashboard', getDashboardStats);
router.delete('/:id', deleteAnalysis);

module.exports = router;
