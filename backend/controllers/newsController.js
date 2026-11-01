const mongoose = require('mongoose');
const Analysis = require('../models/Analysis');
const mlService = require('../services/mlService');

/**
 * @desc    Analyze news text via ML service and persist result in database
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
    if (trimmedText.length < 20) {
      return res.status(400).json({
        success: false,
        message: 'News text must contain at least 20 characters for meaningful analysis.',
      });
    }

    const trimmedTitle = newsTitle && typeof newsTitle === 'string' ? newsTitle.trim() : '';

    // Invoke external ML microservice to get prediction and explainability features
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

    return res.status(201).json({
      success: true,
      message: 'News content successfully analyzed and recorded.',
      data: analysisRecord,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get paginated historical analyses for the authenticated user
 * @route   GET /api/news/history
 * @access  Private
 */
const getAnalysisHistory = async (req, res, next) => {
  try {
    // Parse and sanitize query pagination parameters
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const userFilter = { userId: req.user._id };

    // Execute queries in parallel using compound index { userId: 1, createdAt: -1 }
    const [analyses, totalRecords] = await Promise.all([
      Analysis.find(userFilter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Analysis.countDocuments(userFilter),
    ]);

    const totalPages = Math.ceil(totalRecords / limit) || 1;

    return res.status(200).json({
      success: true,
      pagination: {
        total: totalRecords,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      data: analyses,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Aggregate user dashboard metrics: total count, real/fake count, average confidence
 * @route   GET /api/news/stats
 * @access  Private
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user._id);

    // MongoDB aggregation pipeline for efficient database-level calculation
    const pipeline = [
      {
        $match: { userId: userObjectId },
      },
      {
        $group: {
          _id: null,
          totalAnalyses: { $sum: 1 },
          realCount: {
            $sum: {
              $cond: [{ $eq: ['$prediction', 'Likely Real'] }, 1, 0],
            },
          },
          fakeCount: {
            $sum: {
              $cond: [{ $eq: ['$prediction', 'Likely Fake'] }, 1, 0],
            },
          },
          averageConfidence: { $avg: '$confidenceScore' },
        },
      },
      {
        $project: {
          _id: 0,
          totalAnalyses: 1,
          realCount: 1,
          fakeCount: 1,
          averageConfidence: { $round: ['$averageConfidence', 2] },
        },
      },
    ];

    const results = await Analysis.aggregate(pipeline);

    // Return aggregated results or fallback zeroes if user has no records yet
    const stats = results.length > 0
      ? results[0]
      : {
          totalAnalyses: 0,
          realCount: 0,
          fakeCount: 0,
          averageConfidence: 0,
        };

    // Calculate real/fake percentages for rich UI dashboards
    const realPercentage = stats.totalAnalyses > 0
      ? Math.round((stats.realCount / stats.totalAnalyses) * 10000) / 100
      : 0;

    const fakePercentage = stats.totalAnalyses > 0
      ? Math.round((stats.fakeCount / stats.totalAnalyses) * 10000) / 100
      : 0;

    return res.status(200).json({
      success: true,
      data: {
        ...stats,
        realPercentage,
        fakePercentage,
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

    // Validate MongoDB ObjectId representation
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

    // Strict ownership verification to prevent Insecure Direct Object References (IDOR)
    if (analysis.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to delete this analysis record.',
      });
    }

    await analysis.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Analysis record deleted successfully.',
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
