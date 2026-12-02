import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { getAnalyticsSummary, getGameAnalytics, exportCsv, exportJson } from "../../services/api";

interface AnalyticsSummaryResponse {
  total_sessions: number;
  completed_sessions: number;
  abandoned_sessions: number;
  incomplete_sessions: number;
  total_participants: number;
  avg_session_duration_ms: number | null;
  by_game: Record<string, {
    total_sessions: number;
    completed_sessions: number;
    avg_duration_ms: number | null;
  }>;
  by_scenario: Record<string, {
    name: string;
    game_id: string;
    version: string;
    total_sessions: number;
    completed_sessions: number;
    avg_duration_ms: number | null;
  }>;
}

interface GameAnalyticsResponse {
  game_id: string;
  total_sessions: number;
  completed_sessions: number;
  abandoned_sessions: number;
  incomplete_sessions: number;
  features: Record<string, {
    mean: number;
    count: number;
    min: number;
    max: number;
  }>;
}

const navItems = [
  { path: "/gamification/admin", label: "Dashboard", icon: "Home" },
  { path: "/gamification/admin/users", label: "Participants", icon: "Users" },
  { path: "/gamification/admin/assignments", label: "Assignments", icon: "ClipboardList" },
  { path: "/gamification/admin/scenarios", label: "Scenarios", icon: "Gamepad2" },
  { path: "/gamification/admin/analytics", label: "Analytics", icon: "BarChart2" },
  { path: "/gamification/admin/reports", label: "Reports", icon: "FileText" },
  { path: "/gamification/admin/settings", label: "Settings", icon: "Settings", comingSoon: true },
];

export function AdminAnalytics() {
  const { user } = useAuth();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<AnalyticsSummaryResponse | null>(null);
  const [gameAnalytics, setGameAnalytics] = useState<Record<string, GameAnalyticsResponse>>({});
  const [selectedGame, setSelectedGame] = useState<string>("grocery");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    loadAnalytics();
  }, [dateFrom, dateTo]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const summaryData = await getAnalyticsSummary(params);
      setSummary(summaryData);

      // Load analytics for each game
      const games = Object.keys(summaryData.by_game);
      const analytics: Record<string, GameAnalyticsResponse> = {};
      for (const game of games) {
        analytics[game] = await getGameAnalytics(game, params);
      }
      setGameAnalytics(analytics);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: "csv" | "json") => {
    try {
      const params: any = {
        format,
        game_id: selectedGame,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      };
      const blob = format === "csv" ? await exportCsv(params) : await exportJson(params);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `analytics_${selectedGame}_${new Date().toISOString().split("T")[0]}.${format}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to export ${format.toUpperCase()}`);
    }
  };

  const formatDuration = (ms: number | null) => {
    if (!ms) return "N/A";
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const isActive = (path: string) => location.pathname === path;

  if (loading && !summary) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex">
          <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
            <div className="p-6 border-b border-gray-200">
              <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>
            </div>
          </aside>
          <main className="flex-1 p-8 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </main>
        </div>
      </div>
    );
  }

  const games = summary ? Object.keys(summary.by_game) : [];
  const currentGameAnalytics = gameAnalytics[selectedGame];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        {/* Sidebar Navigation */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-screen flex flex-col">
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>
            <p className="text-sm text-gray-600 mt-1">Work Gamification</p>
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive(item.path)
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-gray-700 hover:bg-gray-100"
                } ${item.comingSoon ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <span className="w-5 h-5 flex items-center justify-center">
                  {item.icon === "Home" && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>}
                  {item.icon === "Users" && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>}
                  {item.icon === "ClipboardList" && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>}
                  {item.icon === "Gamepad2" && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>}
                  {item.icon === "BarChart2" && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>}
                  {item.icon === "FileText" && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
                  {item.icon === "Settings" && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
                  {item.comingSoon && <span className="ml-auto text-xs bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded">Soon</span>}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="p-4 border-t border-gray-200">
            <div className="text-xs text-gray-500">
              Signed in as {user?.full_name || user?.email}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-6">
              {error}
            </div>
          )}

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
            <p className="text-gray-600 mt-1">Game performance metrics and session analytics</p>
          </div>

          {/* Filters */}
          <div className="bg-white p-4 rounded-lg border shadow-sm mb-6 flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Game</label>
              <select
                value={selectedGame}
                onChange={(e) => setSelectedGame(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {games.map(game => (
                  <option key={game} value={game}>{game.charAt(0).toUpperCase() + game.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date From</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date To</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleExport("csv")}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
              >
                Export CSV
              </button>
              <button
                onClick={() => handleExport("json")}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700"
              >
                Export JSON
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          {summary && (
            <div className="grid gap-4 md:grid-cols-4 mb-8">
              <div className="bg-white p-6 rounded-lg shadow border">
                <p className="text-sm text-gray-600">Total Sessions</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{summary.total_sessions}</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow border">
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{summary.completed_sessions}</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow border">
                <p className="text-sm text-gray-600">Abandoned</p>
                <p className="text-3xl font-bold text-red-600 mt-1">{summary.abandoned_sessions}</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow border">
                <p className="text-sm text-gray-600">Avg Duration</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{formatDuration(summary.avg_session_duration_ms)}</p>
              </div>
            </div>
          )}

          {/* Game Sessions by Game */}
          {summary && (
            <div className="bg-white rounded-lg border shadow-sm p-5 mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Sessions by Game</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={Object.entries(summary.by_game).map(([game, data]) => ({
                    name: game.charAt(0).toUpperCase() + game.slice(1),
                    total: data.total_sessions,
                    completed: data.completed_sessions,
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" name="Total" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Game-specific Analytics */}
          {currentGameAnalytics && (
            <div className="space-y-6">
              <div className="bg-white rounded-lg border shadow-sm p-5">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {selectedGame.charAt(0).toUpperCase() + selectedGame.slice(1)} Game - Feature Analytics
                </h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={Object.entries(currentGameAnalytics.features).map(([feature, data]) => ({
                      name: feature.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
                      mean: data.mean,
                      min: data.min,
                      max: data.max,
                      count: data.count,
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} />
                      <Tooltip
                        formatter={(value: any) => [(typeof value === "number" ? value : 0).toFixed(2), ""]}
                        labelFormatter={(label: any) => String(label)}
                      />
                      <Legend />
                      <Bar dataKey="mean" name="Mean" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-lg border shadow-sm p-5">
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">Completion Rate</h4>
                  <p className="text-3xl font-bold text-green-600">
                    {currentGameAnalytics.total_sessions > 0
                      ? ((currentGameAnalytics.completed_sessions / currentGameAnalytics.total_sessions) * 100).toFixed(1)
                      : 0}%
                  </p>
                </div>
                <div className="bg-white rounded-lg border shadow-sm p-5">
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">Abandonment Rate</h4>
                  <p className="text-3xl font-bold text-red-600">
                    {currentGameAnalytics.total_sessions > 0
                      ? ((currentGameAnalytics.abandoned_sessions / currentGameAnalytics.total_sessions) * 100).toFixed(1)
                      : 0}%
                  </p>
                </div>
                <div className="bg-white rounded-lg border shadow-sm p-5">
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">Incomplete Rate</h4>
                  <p className="text-3xl font-bold text-amber-600">
                    {currentGameAnalytics.total_sessions > 0
                      ? ((currentGameAnalytics.incomplete_sessions / currentGameAnalytics.total_sessions) * 100).toFixed(1)
                      : 0}%
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Scenarios Table */}
          {summary && (
            <div className="bg-white rounded-lg border shadow-sm p-5">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Sessions by Scenario</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b">
                      <th className="pb-2 font-medium">Scenario</th>
                      <th className="pb-2 font-medium text-right">Game</th>
                      <th className="pb-2 font-medium text-right">Version</th>
                      <th className="pb-2 font-medium text-right">Total</th>
                      <th className="pb-2 font-medium text-right">Completed</th>
                      <th className="pb-2 font-medium text-right">Avg Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(summary.by_scenario).map(([id, data]) => (
                      <tr key={id} className="border-b border-gray-100">
                        <td className="py-2 font-medium">{data.name}</td>
                        <td className="py-2 text-right capitalize">{data.game_id}</td>
                        <td className="py-2 text-right font-mono">{data.version}</td>
                        <td className="py-2 text-right">{data.total_sessions}</td>
                        <td className="py-2 text-right text-green-600">{data.completed_sessions}</td>
                        <td className="py-2 text-right">{formatDuration(data.avg_duration_ms)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default AdminAnalytics;