const mongoose = require('mongoose');
const Analysis = require('../models/Analysis');
const mlService = require('../services/mlService');

/**
 * @desc    Analyze news text via ML service/mock and persist result in database
 * @route   POST /api/news/analyze
 * @access  Private
 */
const analyzeNews = async (req, res, next) => {
  try {
    const { newsText, newsTitle } = req.body;

    // Validate newsText input presence and minimum length
    if (!newsText || typeof newsText !== 'string' || newsText.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'News text is required for analysis.',
      });
    }

    const trimmedText = newsText.trim();
    if (trimmedText.length < 5) {
      return res.status(400).json({
        success: false,
        message: 'News text must contain at least 5 characters.',
      });
    }

    const trimmedTitle = newsTitle && typeof newsTitle === 'string' ? newsTitle.trim() : '';

    // Invoke ML service with mock fallback
    const mlResult = await mlService.predictNews(trimmedText, trimmedTitle);

    // Persist analysis record associated with authenticated user
    const analysisRecord = await Analysis.create({
      userId: req.user._id,
      newsTitle: trimmedTitle,
      newsText: trimmedText,
      prediction: mlResult.prediction,
      confidenceScore: mlResult.confidenceScore,
      explanation: mlResult.explanation,
    });

    const explanationWords = (mlResult.explanation && Array.isArray(mlResult.explanation.influentialTokens))
      ? mlResult.explanation.influentialTokens.map((t) => t.word)
      : [];

    return res.status(201).json({
      success: true,
      message: 'News content successfully analyzed and recorded.',
      prediction: analysisRecord.prediction,
      confidenceScore: analysisRecord.confidenceScore,
      explanation: explanationWords,
      data: analysisRecord,
      historyId: analysisRecord._id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get historical analyses for the authenticated user
 * @route   GET /api/news/history
 * @access  Private
 */
const getAnalysisHistory = async (req, res, next) => {
  try {
    const userFilter = { userId: req.user._id };

    const analyses = await Analysis.find(userFilter)
      .sort({ createdAt: -1 })
      .lean();

    // Map explanation tokens to string array for frontend compatibility if needed
    const formattedAnalyses = analyses.map((item) => ({
      ...item,
      explanation: (item.explanation && Array.isArray(item.explanation.influentialTokens))
        ? item.explanation.influentialTokens.map((t) => t.word)
        : Array.isArray(item.explanation)
        ? item.explanation
        : [],
    }));

    return res.status(200).json(formattedAnalyses);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Aggregate user dashboard metrics: total count, real/fake count, average confidence
 * @route   GET /api/news/stats or /api/news/dashboard
 * @access  Private
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user._id);

    const totalAnalyses = await Analysis.countDocuments({ userId: userObjectId });
    const realCount = await Analysis.countDocuments({
      userId: userObjectId,
      prediction: { $regex: /real/i },
    });
    const fakeCount = await Analysis.countDocuments({
      userId: userObjectId,
      prediction: { $regex: /fake/i },
    });

    return res.status(200).json({
      totalAnalyses,
      realCount,
      fakeCount,
      data: {
        totalAnalyses,
        realCount,
        fakeCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a specific analysis record strictly belonging to the authenticated user
 * @route   DELETE /api/news/:id
 * @access  Private
 */
const deleteAnalysis = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid analysis ID format.',
      });
    }

    const analysis = await Analysis.findById(id);

    if (!analysis) {
      return res.status(404).json({
        success: false,
        message: 'Analysis record not found.',
      });
    }

    if (analysis.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to delete this analysis record.',
      });
    }

    await analysis.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Record deleted successfully',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeNews,
  getAnalysisHistory,
  getDashboardStats,
  deleteAnalysis,
};
