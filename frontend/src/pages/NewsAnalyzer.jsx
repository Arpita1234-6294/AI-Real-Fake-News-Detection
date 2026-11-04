import { useState } from "react";
import api from "../services/api";

function NewsAnalyzer() {
  const [news, setNews] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!news.trim()) {
      setMessage("Please enter news to analyze.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setMessage("Please login before analyzing news.");
      return;
    }

    setLoading(true);
    setMessage("");
    setResult(null);

    try {
      const response = await api.post("/news/analyze", {
        newsText: news.trim(),
      });

      const resData = response.data;
      const normalizedResult = {
        prediction: resData.prediction || resData.data?.prediction || "Unknown",
        confidenceScore: resData.confidenceScore ?? resData.data?.confidenceScore ?? 0,
        explanation: Array.isArray(resData.explanation)
          ? resData.explanation
          : resData.data?.explanation?.influentialTokens?.map((t) => t.word) || [],
      };

      setResult(normalizedResult);
      setMessage("News analyzed successfully!");
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Failed to analyze news. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const clearNews = () => {
    setNews("");
    setMessage("");
    setResult(null);
  };

  const prediction = String(result?.prediction || "");
  const predictionClass = prediction.toLowerCase().includes("real")
    ? "real"
    : prediction.toLowerCase().includes("fake")
    ? "fake"
    : prediction.toLowerCase();

  // SHAP explanation data
  const explanation = result?.explanation || {};

  const fakeWords = explanation.fakeSupportingWords || [];
  const realWords = explanation.realSupportingWords || [];

  return (
    <main className="analyzer-container">
      <div className="analyzer-wrapper">

        <div className="analyzer-header">
          <span className="analyzer-label">
            ✦ AI-POWERED VERIFICATION
          </span>

          <h1>Analyze News with AI</h1>

          <p>
            Verify news headlines and articles using
            artificial intelligence and machine learning.
          </p>
        </div>

        <form
          className="analyzer-form"
          onSubmit={handleSubmit}
        >
          <div className="analyzer-form-header">
            <div>
              <h2>News Content</h2>
              <p>
                Enter a headline or paste a complete article.
              </p>
            </div>

            <span className="analyzer-counter">
              {news.length} characters
            </span>
          </div>

          <textarea
            rows="9"
            placeholder="Paste your news headline or article here..."
            value={news}
            onChange={(e) => setNews(e.target.value)}
            required
          />

          <div className="analyzer-actions">
            <button
              type="button"
              className="analyzer-clear-btn"
              onClick={clearNews}
              disabled={loading || !news}
            >
              Clear Text
            </button>

            <button
              type="submit"
              className="analyzer-submit-btn"
              disabled={loading || !news.trim()}
            >
              {loading ? (
                <>
                  <span className="analyzer-spinner"></span>
                  Analyzing...
                </>
              ) : (
                "✦ Analyze News"
              )}
            </button>
          </div>

          {message && (
            <p
              className={
                "analyzer-message " +
                (result ? "success" : "error")
              }
              role="status"
            >
              {message}
            </p>
          )}

          {result && (
            <div className="analysis-result">

              <div className="analysis-result-header">
                <h3>Analysis Result</h3>

                <span
                  className={`analysis-prediction ${predictionClass}`}
                >
                  {prediction}
                </span>
              </div>

              <p className="analysis-disclaimer">
                AI predictions are estimates, not definitive
                fact-checking conclusions.
              </p>

              {result.confidenceScore != null && (
                <div className="analysis-confidence">
                  <div className="analysis-confidence-label">
                    <span>Confidence Score</span>

                    <strong>
                      {result.confidenceScore}%
                    </strong>
                  </div>

                  <progress
                    value={Math.max(
                      0,
                      Math.min(
                        100,
                        Number(result.confidenceScore) || 0
                      )
                    )}
                    max="100"
                  />
                </div>
              )}

              {/* SHAP Explanation */}
              {(fakeWords.length > 0 || realWords.length > 0) && (
                <div className="analysis-explanation">

                  <h4>SHAP-Based Explanation</h4>

                  <p className="analysis-disclaimer">
                    These words show which direction influenced
                    the model's prediction.
                  </p>

                  {/* Fake Supporting Words */}
                  <div className="shap-section fake-support">
                    <h4>🔴 Fake Supporting Words</h4>

                    {fakeWords.length > 0 ? (
                      <div className="history-explanation">
                        {fakeWords.map((item, index) => (
                          <span key={index}>
                            {item.word} ({item.contribution})
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p>No words supporting FAKE prediction.</p>
                    )}
                  </div>

                  {/* Real Supporting Words */}
                  <div className="shap-section real-support">
                    <h4>🟢 Real Supporting Words</h4>

                    {realWords.length > 0 ? (
                      <div className="history-explanation">
                        {realWords.map((item, index) => (
                          <span key={index}>
                            {item.word} ({item.contribution})
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p>No words supporting REAL prediction.</p>
                    )}
                  </div>

                </div>
              )}

            </div>
          )}
        </form>

        <p className="analyzer-bottom-note">
          NewsVerify AI helps identify potentially
          misleading content. Always verify important
          information with trusted sources.
        </p>

      </div>
    </main>
  );
}

export default NewsAnalyzer;