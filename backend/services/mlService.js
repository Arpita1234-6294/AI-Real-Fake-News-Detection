const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';

// Create a dedicated Axios instance configured for the ML microservice
const mlClient = axios.create({
  baseURL: ML_SERVICE_URL,
  timeout: 25000, // 25 seconds timeout for heavy NLP/Transformer inference
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/**
 * Normalizes classification labels from external models into platform enum values:
 * 'Likely Real' or 'Likely Fake'
 * @param {string|number} rawLabel
 * @returns {'Likely Real' | 'Likely Fake'}
 */
const normalizePrediction = (rawLabel) => {
  if (typeof rawLabel === 'string') {
    const lower = rawLabel.toLowerCase();
    if (lower.includes('real') || lower === 'true' || lower === '0') {
      return 'Likely Real';
    }
    if (lower.includes('fake') || lower === 'false' || lower === '1') {
      return 'Likely Fake';
    }
  } else if (typeof rawLabel === 'number') {
    return rawLabel === 0 ? 'Likely Real' : 'Likely Fake';
  }
  return 'Likely Fake'; // Default fallback
};

/**
 * Normalizes raw confidence scores into a percentage (0 to 100)
 * @param {number} rawScore
 * @returns {number}
 */
const normalizeConfidence = (rawScore) => {
  if (typeof rawScore !== 'number' || isNaN(rawScore)) {
    return 75.0; // Sensible default
  }
  // If score is a probability between 0 and 1, convert to 0-100 range
  if (rawScore <= 1.0 && rawScore >= 0.0) {
    return Math.round(rawScore * 10000) / 100;
  }
  // Clamp between 0 and 100
  return Math.min(Math.max(Math.round(rawScore * 100) / 100, 0), 100);
};

/**
 * Communicates with the external Python/FastAPI ML prediction service.
 * 
 * @param {string} newsText - Full body text of the article
 * @param {string} [newsTitle=''] - Optional article title
 * @returns {Promise<{
 *   prediction: 'Likely Real' | 'Likely Fake',
 *   confidenceScore: number,
 *   explanation: { summary: string, influentialTokens: Array<{ word: string, score: number }> }
 * }>}
 */
const predictNews = async (newsText, newsTitle = '') => {
  try {
    const payload = {
      text: newsText,
      title: newsTitle || '',
    };

    const response = await mlClient.post('/predict', payload);
    const data = response.data;

    // Format & validate ML prediction output
    const prediction = normalizePrediction(data.prediction || data.label);
    const confidenceScore = normalizeConfidence(data.confidenceScore || data.confidence || data.score);

    // Structure explainability metadata
    const rawTokens = (data.explanation && Array.isArray(data.explanation.influentialTokens))
      ? data.explanation.influentialTokens
      : Array.isArray(data.influential_tokens)
      ? data.influential_tokens
      : [];

    const influentialTokens = rawTokens.map((token) => ({
      word: String(token.word || token.token || '').trim(),
      score: Number(token.score || token.weight || 0),
    })).filter((token) => token.word.length > 0);

    const explanationSummary = (data.explanation && data.explanation.summary)
      ? data.explanation.summary
      : data.summary || `The analysis indicates this content is ${prediction} with ${confidenceScore}% confidence.`;

    return {
      prediction,
      confidenceScore,
      explanation: {
        summary: explanationSummary,
        influentialTokens,
      },
    };
  } catch (error) {
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      const err = new Error(
        `ML Prediction Service is unreachable at '${ML_SERVICE_URL}'. Ensure the FastAPI service is active.`
      );
      err.statusCode = 503;
      throw err;
    }

    if (error.code === 'ECONNABORTED') {
      const err = new Error('ML Prediction Service request timed out during inference.');
      err.statusCode = 504;
      throw err;
    }

    if (error.response) {
      const err = new Error(
        error.response.data?.detail || error.response.data?.message || 'External ML Service returned an error.'
      );
      err.statusCode = error.response.status || 502;
      throw err;
    }

    throw error;
  }
};

module.exports = {
  predictNews,
};
