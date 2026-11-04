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
      const rawExplanation = resData.explanation || resData.data?.explanation;
      const explanationObj =
        rawExplanation && typeof rawExplanation === "object" && !Array.isArray(rawExplanation)
          ? rawExplanation
          : {
              summary: "",
              fakeSupportingWords: [],
              realSupportingWords: [],
              influentialTokens: [],
            };

      const normalizedResult = {
        verdict: resData.verdict || resData.data?.verdict || resData.prediction || resData.data?.prediction || "Unknown",
        prediction: resData.prediction || resData.data?.prediction || "Unknown",
        confidenceScore: resData.confidenceScore ?? resData.data?.confidenceScore ?? 0,
        verificationSource: resData.verificationSource || resData.data?.verificationSource || (resData.factCheck?.found ? "Accredited Fact-Checker Database" : "AI Semantic Credibility Model"),
        sourcePublisher: resData.sourcePublisher || resData.data?.sourcePublisher || resData.factCheck?.publisher || null,
        claimReviewUrl: resData.claimReviewUrl || resData.data?.claimReviewUrl || resData.factCheck?.url || null,
        factCheckerSummary: resData.factCheckerSummary || resData.data?.factCheckerSummary || resData.factCheck?.rating || null,
        explanation: explanationObj,
        factCheck: resData.factCheck || resData.data?.factCheck || null,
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

  const verdict = String(result?.verdict || result?.prediction || "");
  const lowerVerdict = verdict.toLowerCase();
  const isReal = lowerVerdict.includes("real");
  const isTier1FactCheck =
    result?.verificationSource?.includes("Fact-Checker") ||
    Boolean(result?.factCheck && result.factCheck.found);

  // SHAP / Attribution explanation data
  const explanation = result?.explanation || {};

  const fakeWords = explanation.fakeSupportingWords || [];
  const realWords = explanation.realSupportingWords || [];

  return (
    <main className="analyzer-container min-h-screen w-full flex flex-col">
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

                {isReal ? (
                  <span className="badge badge-real px-3.5 py-1.5 rounded-lg text-sm md:text-base font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 flex items-center gap-2 shadow-xs">
                    <span className="font-extrabold text-base leading-none">✓</span> Likely Real
                  </span>
                ) : (
                  <span className="badge badge-fake px-3.5 py-1.5 rounded-lg text-sm md:text-base font-bold bg-red-50 text-red-600 border border-red-300 flex items-center gap-2 shadow-xs">
                    <span className="font-extrabold text-base leading-none">!</span> Likely Fake
                  </span>
                )}
              </div>

              <p className="analysis-disclaimer">
                AI predictions are estimates, not definitive fact-checking conclusions.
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

              {/* Verified Fact-Check Match Card */}
              {isTier1FactCheck && result.factCheck && (
                <div className="analysis-explanation" style={{ borderLeft: "4px solid #3b82f6", marginTop: "1rem" }}>
                  <h4>🔍 Verified Fact-Check Match</h4>
                  <p className="analysis-disclaimer">
                    Independent consensus retrieved via Google Fact Check Tools API:
                  </p>
                  {result.factCheckerSummary && (
                    <div style={{ padding: "0.5rem 0", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                      <p>
                        <strong>Fact-Checker Verdict:</strong>{" "}
                        <span style={{ color: !isReal ? "#ef4444" : "#10b981", fontWeight: "bold" }}>
                          {result.factCheckerSummary}
                        </span>{" "}
                        {result.sourcePublisher && <span>(reviewed by <em>{result.sourcePublisher}</em>)</span>}
                      </p>
                      {result.claimReviewUrl && (
                        <p style={{ marginTop: "0.25rem" }}>
                          <a
                            href={result.claimReviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "#60a5fa", fontSize: "0.85rem", textDecoration: "underline" }}
                          >
                            Read full fact-check review on {result.sourcePublisher || "publisher website"} ↗
                          </a>
                        </p>
                      )}
                    </div>
                  )}
                  {result.factCheck.claims && result.factCheck.claims.length > 0 && (
                    <div className="fact-check-list" style={{ marginTop: "0.5rem" }}>
                      {result.factCheck.claims.map((c, i) => (
                        <div key={i} style={{ padding: "0.5rem 0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                          <p><strong>Claim:</strong> "{c.text}"</p>
                          <p>
                            <strong>Rating:</strong>{" "}
                            <span style={{ color: c.verdict === "Fake" ? "#ef4444" : "#10b981", fontWeight: "bold" }}>
                              {c.rating}
                            </span>{" "}
                            (reviewed by <em>{c.publisher}</em>)
                          </p>
                          {c.url && (
                            <a href={c.url} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa", fontSize: "0.85rem", textDecoration: "underline" }}>
                              Source review ↗
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Attribution & Linguistic Explanation */}
              {(fakeWords.length > 0 || realWords.length > 0) && (
                <div className="analysis-explanation">

                  <h4>Model Attribution & Explanations</h4>

                  <p className="analysis-disclaimer">
                    These key terms exerted the strongest statistical pull on the model's classification.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                    {/* Fake Supporting Words */}
                    <div className="shap-section fake-support bg-red-50/40 border border-red-100 rounded-xl p-4">
                      <div className="shap-section-header flex items-center gap-2 mb-3">
                        <span className="shap-indicator-dot fake w-2.5 h-2.5 rounded-full bg-red-500 shadow-sm shadow-red-500/50 shrink-0"></span>
                        <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                          Fake Supporting Words
                        </h4>
                      </div>

                      {fakeWords.length > 0 ? (
                        <div className="flex flex-wrap gap-2.5">
                          {fakeWords.map((item, idx) => {
                            const wordText = typeof item === "string" ? item : (item?.word || (Array.isArray(item) ? item[0] : String(item)));
                            return (
                              <span
                                key={idx}
                                className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-red-50 text-red-700 border border-red-300 shadow-xs flex items-center justify-center"
                              >
                                {wordText}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400 italic" style={{ margin: 0 }}>No words supporting FAKE prediction.</p>
                      )}
                    </div>

                    {/* Real Supporting Words */}
                    <div className="shap-section real-support bg-emerald-50/40 border border-emerald-100 rounded-xl p-4">
                      <div className="shap-section-header flex items-center gap-2 mb-3">
                        <span className="shap-indicator-dot real w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 shrink-0"></span>
                        <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                          Real Supporting Words
                        </h4>
                      </div>

                      {realWords.length > 0 ? (
                        <div className="flex flex-wrap gap-2.5">
                          {realWords.map((item, idx) => {
                            const wordText = typeof item === "string" ? item : (item?.word || (Array.isArray(item) ? item[0] : String(item)));
                            return (
                              <span
                                key={idx}
                                className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-xs flex items-center justify-center"
                              >
                                {wordText}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400 italic" style={{ margin: 0 }}>No words supporting REAL prediction.</p>
                      )}
                    </div>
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
