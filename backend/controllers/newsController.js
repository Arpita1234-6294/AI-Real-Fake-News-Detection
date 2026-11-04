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

    // Invoke ML service with hybrid fact checking and model fallback
    const mlResult = await mlService.predictNews(trimmedText, trimmedTitle);

    // Persist analysis record associated with authenticated user
    const analysisRecord = await Analysis.create({
      userId: req.user._id,
      newsTitle: trimmedTitle,
      newsText: trimmedText,
      prediction: mlResult.prediction,
      verdict: mlResult.verdict || mlResult.prediction,
      confidenceScore: mlResult.confidenceScore,
      verificationSource: mlResult.verificationSource || 'AI Semantic Credibility Model',
      sourcePublisher: mlResult.sourcePublisher || null,
      claimReviewUrl: mlResult.claimReviewUrl || null,
      factCheckerSummary: mlResult.factCheckerSummary || null,
      rawLogits: mlResult.rawLogits,
      probabilities: mlResult.probabilities,
      explanation: mlResult.explanation,
      factCheck: mlResult.factCheck,
    });

    return res.status(201).json({
      success: true,
      message: 'News content successfully analyzed and recorded.',
      prediction: analysisRecord.prediction,
      verdict: analysisRecord.verdict || analysisRecord.prediction,
      confidenceScore: analysisRecord.confidenceScore,
      verificationSource: analysisRecord.verificationSource,
      sourcePublisher: analysisRecord.sourcePublisher,
      claimReviewUrl: analysisRecord.claimReviewUrl,
      factCheckerSummary: analysisRecord.factCheckerSummary,
      explanation: mlResult.explanation,
      factCheck: mlResult.factCheck,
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

    // Map explanation tokens to string array for frontend compatibility while preserving details
    const formattedAnalyses = analyses.map((item) => {
      let keywords = [];
      if (Array.isArray(item.explanation)) {
        keywords = item.explanation;
      } else if (item.explanation && typeof item.explanation === 'object') {
        const tokens = item.explanation.influentialTokens || [];
        const fakes = item.explanation.fakeSupportingWords || [];
        const reals = item.explanation.realSupportingWords || [];
        const combined = [
          ...fakes.map((w) => (typeof w === 'string' ? w : w.word)),
          ...reals.map((w) => (typeof w === 'string' ? w : w.word)),
          ...tokens.map((w) => (typeof w === 'string' ? w : w.word)),
        ];
        keywords = [...new Set(combined.filter(Boolean))];
      }

      return {
        ...item,
        explanation: keywords,
        explanationDetails: item.explanation,
      };
    });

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

    const stats = await Analysis.aggregate([
      { $match: { userId: userObjectId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          realCount: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ['$prediction', 'Likely Real'] },
                    { $eq: ['$prediction', 'Real'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          fakeCount: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ['$prediction', 'Likely Fake'] },
                    { $eq: ['$prediction', 'Fake'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          avgConfidence: { $avg: '$confidenceScore' },
        },
      },
    ]);

    const result = stats[0] || {
      total: 0,
      realCount: 0,
      fakeCount: 0,
      avgConfidence: 0,
    };

    return res.status(200).json({
      success: true,
      stats: {
        total: result.total,
        realCount: result.realCount,
        fakeCount: result.fakeCount,
        avgConfidence: Math.round((result.avgConfidence || 0) * 10) / 10,
      },
      data: {
        total: result.total,
        realCount: result.realCount,
        fakeCount: result.fakeCount,
        avgConfidence: Math.round((result.avgConfidence || 0) * 10) / 10,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a specific analysis record
 * @route   DELETE /api/news/:id
 * @access  Private
 */
const deleteAnalysis = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid analysis record ID format.',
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
        message: 'Forbidden: You do not have permission to delete this record.',
      });
    }

    await Analysis.deleteOne({ _id: id });

    return res.status(200).json({
      success: true,
      message: 'Analysis record deleted successfully.',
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
