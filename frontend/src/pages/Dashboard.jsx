import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/news/dashboard');
        const data = res.data?.data || res.data;
        setStats(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <p className="text-gray-400 text-lg animate-pulse">Loading dashboard...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <p className="text-red-500 text-lg">{error || 'Unable to load statistics.'}</p>
      </div>
    );
  }

  const totalAnalyses = stats.totalAnalyses || 0;
  const realCount = stats.realCount || 0;
  const fakeCount = stats.fakeCount || 0;

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-10 sm:px-8 lg:px-20">
      <h1 className="text-3xl sm:text-4xl font-bold mb-2 text-indigo-400">Dashboard</h1>
      <p className="text-gray-400 text-sm mb-10">Your analysis overview at a glance.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-gray-800 rounded-2xl p-6 shadow-lg flex flex-col items-center justify-center gap-2">
          <p className="text-gray-400 text-xs uppercase tracking-widest">Total Analyses</p>
          <p className="text-5xl font-extrabold text-white">{totalAnalyses}</p>
        </div>

        <div className="bg-green-900/30 border border-green-700 rounded-2xl p-6 shadow-lg flex flex-col items-center justify-center gap-2">
          <p className="text-green-400 text-xs uppercase tracking-widest">Real News</p>
          <p className="text-5xl font-extrabold text-green-300">{realCount}</p>
        </div>

        <div className="bg-red-900/30 border border-red-700 rounded-2xl p-6 shadow-lg flex flex-col items-center justify-center gap-2">
          <p className="text-red-400 text-xs uppercase tracking-widest">Fake News</p>
          <p className="text-5xl font-extrabold text-red-300">{fakeCount}</p>
        </div>
      </div>

      <div className="mt-12 bg-gray-800 rounded-2xl p-6 shadow-lg">
        <h2 className="text-lg font-semibold mb-5 text-gray-300">Prediction Breakdown</h2>

        <div className="w-full bg-gray-700 rounded-full h-4 overflow-hidden flex">
          {totalAnalyses > 0 ? (
            <>
              <div
                className="bg-green-500 h-4 transition-all duration-500"
                style={{ width: `${(realCount / totalAnalyses) * 100}%` }}
              />
              <div
                className="bg-red-500 h-4 transition-all duration-500"
                style={{ width: `${(fakeCount / totalAnalyses) * 100}%` }}
              />
            </>
          ) : (
            <div className="bg-gray-600 h-4 w-full" />
          )}
        </div>

        <div className="flex justify-between mt-3 text-sm text-gray-400">
          <span className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-green-500" />
            Real:{' '}
            {totalAnalyses > 0
              ? `${((realCount / totalAnalyses) * 100).toFixed(1)}%`
              : '0%'}
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-red-500" />
            Fake:{' '}
            {totalAnalyses > 0
              ? `${((fakeCount / totalAnalyses) * 100).toFixed(1)}%`
              : '0%'}
          </span>
        </div>
      </div>
    </div>
  );
}
