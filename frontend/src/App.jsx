import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import AnalysisHistory from './pages/AnalysisHistory.jsx';
import NewsAnalyzer from './pages/NewsAnalyzer.jsx';
import './index.css';

function Navbar() {
  const linkClass = ({ isActive }) =>
    `px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isActive
      ? 'bg-indigo-600 text-white'
      : 'text-gray-400 hover:text-white hover:bg-gray-800'
    }`;

  return (
    <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <span className="text-indigo-400 font-bold text-lg tracking-tight">
          FakeNews<span className="text-white">Detector</span>
        </span>
        <div className="flex flex-wrap gap-2">
          <NavLink to="/" end className={linkClass}>Dashboard</NavLink>
          <NavLink to="/analyze" className={linkClass}>Analyze</NavLink>
          <NavLink to="/history" className={linkClass}>History</NavLink>
        </div>
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-950 text-white">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/analyze" element={<NewsAnalyzer />} />
            <Route path="/history" element={<AnalysisHistory />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}