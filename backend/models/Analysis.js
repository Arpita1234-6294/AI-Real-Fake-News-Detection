const mongoose = require('mongoose');

/**
 * Embedded schema representing individual word/token attribution score
 * (e.g. derived from SHAP, LIME, or attention weights)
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
  },
  { _id: false }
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
      minlength: [20, 'News text must contain at least 20 characters for a valid analysis.'],
    },
    prediction: {
      type: String,
      required: [true, 'Prediction is required.'],
      enum: {
        values: ['Likely Real', 'Likely Fake'],
        message: '{VALUE} is not a valid prediction result.',
      },
    },
    confidenceScore: {
      type: Number,
      required: [true, 'Confidence score is required.'],
      min: [0, 'Confidence score must be at least 0.'],
      max: [100, 'Confidence score cannot exceed 100.'],
    },
    explanation: {
      type: explanationSchema,
      default: () => ({ summary: '', influentialTokens: [] }),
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
