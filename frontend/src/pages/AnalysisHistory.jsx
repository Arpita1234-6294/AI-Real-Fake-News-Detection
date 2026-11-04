import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function AnalysisHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [filter, setFilter] = useState("All");

  const fetchHistory = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await api.get("/news/history");
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      setHistory(list);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to load analysis history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this analysis?"
    );

    if (!confirmed) return;

    setDeletingId(id);

    try {
      await api.delete(`/news/${id}`);

      setHistory((prev) =>
        prev.filter((item) => item._id !== id)
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Failed to delete record."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const totalCount = history.length;

  const realCount = history.filter(
    (item) => item.prediction?.toLowerCase().includes("real")
  ).length;

  const fakeCount = history.filter(
    (item) => item.prediction?.toLowerCase().includes("fake")
  ).length;

  const filteredHistory = history.filter((item) => {
    if (filter === "All") return true;

    return (
      item.prediction?.toLowerCase().includes(filter.toLowerCase())
    );
  });

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <main className="history-container min-h-screen w-full flex flex-col">
      <div className="history-wrapper">

        {/* PAGE HEADER */}
        <section className="history-page-header">
          <div>
            <span className="history-page-label">
              ✦ YOUR ANALYSIS DASHBOARD
            </span>

            <h1>Analysis History</h1>

            <p>
              Review your previous news analyses
              and manage your saved results.
            </p>
          </div>

          <Link
            to="/analyzer"
            className="history-new-btn"
          >
            + New Analysis
          </Link>
        </section>

        {loading ? (
          <div className="history-state-card" role="status">
            <div className="history-loading-icon">◌</div>
            <h3>Loading your history...</h3>
            <p>Please wait while we fetch your analyses.</p>
          </div>
        ) : error ? (
          <div className="history-state-card">
            <div className="history-state-icon">!</div>
            <h3>Unable to Load History</h3>
            <p>{error}</p>

            <button
              className="history-retry-btn"
              onClick={fetchHistory}
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* SUMMARY CARDS */}
            <section className="history-stats">

              <div className="history-stat-card">
                <div className="history-stat-icon total">
                  📊
                </div>

                <div>
                  <p>Total Analyses</p>
                  <h2>{totalCount}</h2>
                </div>
              </div>

              <div className="history-stat-card">
                <div className="history-stat-icon real">
                  ✓
                </div>

                <div>
                  <p>Likely Real</p>
                  <h2>{realCount}</h2>
                </div>
              </div>

              <div className="history-stat-card">
                <div className="history-stat-icon fake">
                  !
                </div>

                <div>
                  <p>Likely Fake</p>
                  <h2>{fakeCount}</h2>
                </div>
              </div>

            </section>

            {/* FILTER HEADER */}
            <section className="history-content-header">
              <div>
                <h2>Saved Analyses</h2>
                <p>
                  {filteredHistory.length} records displayed
                </p>
              </div>

              <div className="history-filters">
                {["All", "Real", "Fake"].map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={
                      filter === type
                        ? "history-filter active"
                        : "history-filter"
                    }
                    onClick={() => setFilter(type)}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </section>

            {/* EMPTY STATE */}
            {history.length === 0 ? (
              <div className="history-state-card">
                <div className="history-empty-icon">📰</div>

                <h3>No Analyses Yet</h3>

                <p>
                  You haven't analyzed any news yet.
                  Start your first analysis to see
                  your results here.
                </p>

                <Link
                  to="/analyzer"
                  className="history-empty-btn"
                >
                  Analyze Your First News →
                </Link>
              </div>
            ) : filteredHistory.length === 0 ? (
              <div className="history-state-card">
                <h3>No {filter} Predictions Found</h3>
                <p>
                  There are no saved analyses matching
                  this filter.
                </p>

                <button
                  className="history-retry-btn"
                  onClick={() => setFilter("All")}
                >
                  View All
                </button>
              </div>
            ) : (
              <div className="history-list">

                {filteredHistory.map((item) => {
                  const prediction =
                    item.prediction || "Unknown";

                  const isReal = prediction.toLowerCase().includes("real");
                  const predictionType = isReal ? "real" : "fake";

                  const confidence = Number(
                    item.confidenceScore
                  );

                  const validConfidence =
                    Number.isFinite(confidence)
                      ? Math.max(
                          0,
                          Math.min(100, confidence)
                        )
                      : null;

                  return (
                    <article
                      className="history-card"
                      key={item._id}
                    >
                      <div className="history-card-top">
                        <div className="history-card-title">
                          <span className="history-news-icon">
                            📰
                          </span>

                          <div>
                            <h3>News Analysis</h3>
                            <p>
                              {formatDate(item.createdAt)}
                            </p>
                          </div>
                        </div>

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

                      <div className="history-news-box">
                        <p>
                          {item.newsText ||
                            "News content unavailable."}
                        </p>
                      </div>

                      <div className="history-card-bottom">

                        <div className="history-confidence">
                          <span>AI Confidence</span>

                          <strong>
                            {validConfidence !== null
                              ? `${validConfidence.toFixed(1)}%`
                              : "N/A"}
                          </strong>

                          <div className="history-progress-track">
                            <div
                              className={`history-progress-fill ${predictionType}`}
                              style={{
                                width: `${
                                  validConfidence ?? 0
                                }%`
                              }}
                            />
                          </div>
                        </div>

                        <button
                          className="history-delete-btn"
                          onClick={() =>
                            handleDelete(item._id)
                          }
                          disabled={deletingId === item._id}
                        >
                          {deletingId === item._id
                            ? "Deleting..."
                            : "Delete"}
                        </button>

                      </div>

                      {Array.isArray(item.explanation) &&
                        item.explanation.length > 0 && (
                          <div className="history-explanation">
                            <strong>
                              Analysis Keywords:
                            </strong>

                            <div className="history-keywords">
                              {item.explanation.map(
                                (word, index) => (
                                  <span key={index}>
                                    {word}
                                  </span>
                                )
                              )}
                            </div>
                          </div>
                        )}

                    </article>
                  );
                })}

              </div>
            )}

            <p className="history-disclaimer">
              AI predictions are estimates, not definitive
              fact checks. Verify important claims with
              trusted sources.
            </p>
          </>
        )}

      </div>
    </main>
  );
}
