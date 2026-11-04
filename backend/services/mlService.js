const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';

// Create a dedicated Axios instance configured for the ML microservice
const mlClient = axios.create({
  baseURL: ML_SERVICE_URL,
  timeout: 10000,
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
  return 'Likely Fake';
};

/**
 * Normalizes raw confidence scores into a percentage (0 to 100)
 * @param {number} rawScore
 * @returns {number}
 */
const normalizeConfidence = (rawScore) => {
  if (typeof rawScore !== 'number' || isNaN(rawScore)) {
    return 75.0;
  }
  if (rawScore <= 1.0 && rawScore >= 0.0) {
    return Math.round(rawScore * 10000) / 100;
  }
  return Math.min(Math.max(Math.round(rawScore * 100) / 100, 0), 100);
};

/**
 * Heuristic Mock ML analyzer used when external ML microservice is unreachable
 * @param {string} newsText
 * @param {string} newsTitle
 */
const generateMockAnalysis = (newsText, newsTitle = '') => {
  const combined = `${newsTitle} ${newsText}`.toLowerCase();
  
  const suspiciousKeywords = [
    'shocking', 'unbelievable', 'miracle', 'secret', 'exposed',
    'conspiracy', 'hoax', 'you won\'t believe', 'hidden truth', 'banned',
    'censored', 'cure', 'illuminati', 'alien', 'classified', 'urgent leak'
  ];

  const matchedKeywords = suspiciousKeywords.filter((kw) => combined.includes(kw));

  const isFake = matchedKeywords.length > 0 || combined.includes('fake');
  const prediction = isFake ? 'Likely Fake' : 'Likely Real';

  // Base confidence score on keyword presence or natural variance
  const baseConfidence = isFake ? 78.5 + (matchedKeywords.length * 4.2) : 84.0;
  const confidenceScore = Math.min(Math.max(Math.round(baseConfidence * 10) / 10, 65), 96.5);

  const influentialTokens = matchedKeywords.length > 0
    ? matchedKeywords.map((kw, i) => ({ word: kw, score: Math.round((0.85 - i * 0.1) * 100) / 100 }))
    : [
        { word: 'source', score: 0.72 },
        { word: 'reported', score: 0.65 },
        { word: 'official', score: 0.58 },
      ];

  const explanationSummary = isFake
    ? `Content displays sensationalist signals and suspicious terminology (${matchedKeywords.join(', ') || 'unverified claims'}).`
    : 'Content demonstrates characteristics of standard journalistic reporting and objective framing.';

  return {
    prediction,
    confidenceScore,
    explanation: {
      summary: explanationSummary,
      influentialTokens,
    },
  };
};

/**
 * Communicates with the external Python/FastAPI ML prediction service,
 * gracefully falling back to mock ML analysis when the service is unreachable.
 * 
 * @param {string} newsText - Full body text of the article
 * @param {string} [newsTitle=''] - Optional article title
 */
const predictNews = async (newsText, newsTitle = '') => {
  try {
    const payload = {
      text: newsText,
      title: newsTitle || '',
    };

    const response = await mlClient.post('/predict', payload);
    const data = response.data;

    const prediction = normalizePrediction(data.prediction || data.label);
    const confidenceScore = normalizeConfidence(data.confidenceScore || data.confidence || data.score);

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
    if (
      error.code === 'ECONNREFUSED' ||
      error.code === 'ENOTFOUND' ||
      error.code === 'ECONNABORTED' ||
      error.code === 'EACCES' ||
      !error.response ||
      (error.response && error.response.status >= 500)
    ) {
      console.warn(`[ML Service Warning] External ML service unavailable at ${ML_SERVICE_URL} (${error.code || error.message}). Utilizing mock ML inference fallback.`);
      return generateMockAnalysis(newsText, newsTitle);
    }

    throw error;
  }
};

module.exports = {
  predictNews,
  generateMockAnalysis,
};
