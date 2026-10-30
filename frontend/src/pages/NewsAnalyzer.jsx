import { useState } from 'react';
import axios from 'axios';

export default function NewsAnalyzer() {
  const [newsText, setNewsText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!newsText.trim()) {
      setError('Please enter some news text to analyze.');
      return;
    }

    setError('');
    setResult(null);
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        '/api/ml/analyze',
        { newsText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      handleAnalyze();
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-10 sm:px-8 lg:px-20">
      <h1 className="text-3xl sm:text-4xl font-bold mb-2 text-indigo-400">News Analyzer</h1>
      <p className="text-gray-400 text-sm sm:text-base mb-8">
        Paste a news article or headline to detect whether it is real or fake.
      </p>

      <div className="bg-gray-800 rounded-2xl p-6 shadow-lg max-w-3xl w-full">
        <label className="block text-sm font-medium text-gray-300 mb-2">
          News Text
          <span className="ml-2 text-gray-500 font-normal text-xs">(Ctrl + Enter to analyze)</span>
        </label>
        <textarea
          rows={8}
          value={newsText}
          onChange={(e) => setNewsText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Paste your news article or headline here..."
          className="w-full bg-gray-900 text-gray-100 placeholder-gray-600 border border-gray-700 focus:border-indigo-500 focus:outline-none rounded-xl p-4 text-sm resize-none transition-colors duration-200"
        />

        {error && <p className="text-red-400 text-sm mt-3">{error}</p>}

        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="mt-4 w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-white font-semibold px-8 py-3 rounded-xl"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Analyzing...
            </span>
          ) : (
            'Analyze'
          )}
        </button>
      </div>

      {result && (
        <div className="mt-10 max-w-3xl w-full bg-gray-800 rounded-2xl p-6 shadow-lg">
          <h2 className="text-xl font-semibold mb-6 text-gray-200">Analysis Result</h2>

          <div className="flex flex-col sm:flex-row gap-5 mb-6">
            <div className="flex-1 bg-gray-900 rounded-xl p-5 flex flex-col items-center justify-center gap-2">
              <p className="text-gray-400 text-xs uppercase tracking-widest">Prediction</p>
              <span
                className={`text-3xl font-extrabold ${
                  result.prediction === 'Real' ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {result.prediction}
              </span>
            </div>

            <div className="flex-1 bg-gray-900 rounded-xl p-5 flex flex-col items-center justify-center gap-2">
              <p className="text-gray-400 text-xs uppercase tracking-widest">Confidence</p>
              <span className="text-3xl font-extrabold text-white">{result.confidenceScore}%</span>
              <div className="w-full bg-gray-700 rounded-full h-2.5 mt-1">
                <div
                  className={`h-2.5 rounded-full transition-all duration-700 ${
                    result.prediction === 'Real' ? 'bg-green-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${result.confidenceScore}%` }}
                />
              </div>
            </div>
          </div>

          {result.explanation && result.explanation.length > 0 && (
            <div>
              <p className="text-gray-400 text-sm mb-3">Key features influencing this result:</p>
              <div className="flex flex-wrap gap-2">
                {result.explanation.map((word, idx) => (
                  <span
                    key={idx}
                    className="bg-indigo-900/40 border border-indigo-700 text-indigo-300 text-xs px-3 py-1 rounded-md"
                  >
                    {word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
