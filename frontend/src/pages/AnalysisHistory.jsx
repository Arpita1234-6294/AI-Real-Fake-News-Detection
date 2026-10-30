import { useEffect, useState } from 'react';
import axios from 'axios';

export default function AnalysisHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('/api/history', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHistory(res.data);
    } catch (err) {
      setError('Failed to load history.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`/api/history/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHistory((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      alert('Failed to delete record.');
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <p className="text-gray-400 text-lg animate-pulse">Loading history...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <p className="text-red-500 text-lg">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-10 sm:px-8 lg:px-20">
      <h1 className="text-3xl sm:text-4xl font-bold mb-2 text-indigo-400">Analysis History</h1>
      <p className="text-gray-400 text-sm mb-10">All your past news analyses.</p>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center mt-24 text-gray-500">
          <p className="text-xl font-medium">No analyses yet.</p>
          <p className="text-sm mt-2">Head over to the Analyze page to get started.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {history.map((item) => (
            <div
              key={item._id}
              className="bg-gray-800 rounded-2xl p-5 shadow-md flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
            >
              <div className="flex-1 min-w-0">
                <p className="text-gray-300 text-sm leading-relaxed line-clamp-3 mb-4">
                  {item.newsText}
                </p>

                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${
                      item.prediction === 'Real'
                        ? 'bg-green-800/60 text-green-300 border border-green-700'
                        : 'bg-red-800/60 text-red-300 border border-red-700'
                    }`}
                  >
                    {item.prediction}
                  </span>
                  <span className="text-gray-400 text-xs">
                    Confidence:{' '}
                    <span className="text-white font-medium">{item.confidenceScore}%</span>
                  </span>
                  <span className="text-gray-500 text-xs">
                    {new Date(item.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>

                {item.explanation && item.explanation.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {item.explanation.map((word, idx) => (
                      <span
                        key={idx}
                        className="bg-indigo-900/40 border border-indigo-700 text-indigo-300 text-xs px-2 py-1 rounded-md"
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => handleDelete(item._id)}
                className="self-start sm:self-center shrink-0 bg-red-700 hover:bg-red-600 active:scale-95 transition-all text-white text-sm font-medium px-4 py-2 rounded-lg"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
