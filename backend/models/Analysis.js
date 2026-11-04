const mongoose = require('mongoose');

/**
 * Embedded schema representing individual word/token attribution score
 */
const influentialTokenSchema = new mongoose.Schema(
  {
    word: {
      type: String,
      required: [true, 'Token word is required.'],
      trim: true,
    },
    score: {
      type: Number,
      required: [true, 'Token importance score is required.'],
    },
    contribution: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const wordContributionSchema = new mongoose.Schema(
  {
    word: { type: String, trim: true },
    contribution: { type: Number, default: 0 },
    score: { type: Number, default: 0 },
  },
  { _id: false }
);

/**
 * Embedded schema detailing the explainability rationale behind the prediction
 */
const explanationSchema = new mongoose.Schema(
  {
    summary: {
      type: String,
      default: '',
      trim: true,
    },
    influentialTokens: {
      type: [influentialTokenSchema],
      default: [],
    },
    fakeSupportingWords: {
      type: [wordContributionSchema],
      default: [],
    },
    realSupportingWords: {
      type: [wordContributionSchema],
      default: [],
    },
  },
  { _id: false, strict: false }
);

/**
 * Main Schema for News Analysis records
 */
const analysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID reference is required.'],
      index: true,
    },
    newsTitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'News title cannot exceed 300 characters.'],
    },
    newsText: {
      type: String,
      required: [true, 'News text content is required for verification.'],
      trim: true,
      minlength: [5, 'News text must contain at least 5 characters for analysis.'],
    },
    prediction: {
      type: String,
      required: [true, 'Prediction is required.'],
      enum: {
        values: [
          'Likely Real',
          'Likely Fake',
          'Real',
          'Fake',
          'Uncertain / Suspicious (Needs Manual Verification)',
          'Uncertain / Suspicious',
          'Uncertain',
        ],
        message: '{VALUE} is not a valid prediction result.',
      },
    },
    verdict: {
      type: String,
      trim: true,
      default: function () {
        return this.prediction;
      },
    },
    verificationSource: {
      type: String,
      trim: true,
      default: 'AI Semantic Credibility Model',
    },
    sourcePublisher: {
      type: String,
      trim: true,
      default: null,
    },
    claimReviewUrl: {
      type: String,
      trim: true,
      default: null,
    },
    factCheckerSummary: {
      type: String,
      trim: true,
      default: null,
    },
    confidenceScore: {
      type: Number,
      required: [true, 'Confidence score is required.'],
      min: [0, 'Confidence score must be at least 0.'],
      max: [100, 'Confidence score cannot exceed 100.'],
    },
    rawLogits: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    probabilities: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    explanation: {
      type: explanationSchema,
      default: () => ({ summary: '', influentialTokens: [], fakeSupportingWords: [], realSupportingWords: [] }),
    },
    factCheck: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to optimize sorted historical lookups and pagination per user
analysisSchema.index({ userId: 1, createdAt: -1 });

const Analysis = mongoose.model('Analysis', analysisSchema);

module.exports = Analysis;
