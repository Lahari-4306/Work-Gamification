import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  exportCsv,
  exportJson,
  getAnalyticsSummary,
  adminListUsers,
  adminListAssignments,
} from "../../services/api";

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

const navItems = [
  { path: "/gamification/admin", label: "Dashboard", icon: "Home" },
  { path: "/gamification/admin/users", label: "Participants", icon: "Users" },
  { path: "/gamification/admin/assignments", label: "Assignments", icon: "ClipboardList" },
  { path: "/gamification/admin/scenarios", label: "Scenarios", icon: "Gamepad2" },
  { path: "/gamification/admin/analytics", label: "Analytics", icon: "BarChart2" },
  { path: "/gamification/admin/reports", label: "Reports", icon: "FileText" },
  { path: "/gamification/admin/settings", label: "Settings", icon: "Settings", comingSoon: true },
];

export function AdminReports() {
  const { user } = useAuth();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<AnalyticsSummaryResponse | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [reportType, setReportType] = useState<"sessions" | "participants" | "assignments" | "scenarios">("sessions");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [includeRawEvents, setIncludeRawEvents] = useState(false);
  const [gameFilter, setGameFilter] = useState<string>("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [summaryData, usersResponse, assignmentsData] = await Promise.all([
        getAnalyticsSummary(),
        adminListUsers(1, 1000),
        adminListAssignments(),
      ]);
      setSummary(summaryData);
      setUsers((usersResponse.items || []));
      setAssignments(assignmentsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: "csv" | "json") => {
    try {
      const params: any = {
        format,
        game_id: gameFilter || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        include_raw_events: includeRawEvents,
      };
      const blob = format === "csv" ? await exportCsv(params) : await exportJson(params);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report_${reportType}_${new Date().toISOString().split("T")[0]}.${format}`;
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

  if (loading) {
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
                  {item.icon === "Settings" && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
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
            <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
            <p className="text-gray-600 mt-1">Export detailed data for analysis and record-keeping</p>
          </div>

          {/* Filters */}
          <div className="bg-white p-5 rounded-lg border shadow-sm mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Configuration</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Report Type</label>
              <div className="flex flex-wrap gap-3">
                {[
                  { value: "sessions", label: "Game Sessions" },
                  { value: "participants", label: "Participants" },
                  { value: "assignments", label: "Assignments" },
                  { value: "scenarios", label: "Scenarios" },
                ].map(opt => (
                  <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="reportType"
                      value={opt.value}
                      checked={reportType === opt.value}
                      onChange={(e) => setReportType(e.target.value as any)}
                      className="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                    />
                    <span className="text-sm text-gray-700">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Game</label>
                <select
                  value={gameFilter}
                  onChange={(e) => setGameFilter(e.target.value)}
                  className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">All Games</option>
                  <option value="grocery">Grocery</option>
                  <option value="watch">Watch</option>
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
              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeRawEvents}
                    onChange={(e) => setIncludeRawEvents(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                  />
                  <span className="text-sm text-gray-700">Include raw events</span>
                </label>
              </div>
            </div>
          </div>

          {/* Preview */}
          <div className="bg-white rounded-lg border shadow-sm mb-6">
            <div className="p-5 border-b bg-gray-50 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Data Preview</h3>
              <span className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded">
                {reportType.charAt(0).toUpperCase() + reportType.slice(1)}
              </span>
            </div>
            <div className="p-5 max-h-96 overflow-auto">
              {reportType === "sessions" && summary && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-2xl font-bold text-gray-900">{summary.total_sessions}</p>
                      <p className="text-xs text-gray-500">Total Sessions</p>
                    </div>
                    <div className="p-3 bg-green-50 rounded-lg">
                      <p className="text-2xl font-bold text-green-600">{summary.completed_sessions}</p>
                      <p className="text-xs text-gray-500">Completed</p>
                    </div>
                    <div className="p-3 bg-red-50 rounded-lg">
                      <p className="text-2xl font-bold text-red-600">{summary.abandoned_sessions}</p>
                      <p className="text-xs text-gray-500">Abandoned</p>
                    </div>
                    <div className="p-3 bg-amber-50 rounded-lg">
                      <p className="text-2xl font-bold text-amber-600">{summary.incomplete_sessions}</p>
                      <p className="text-xs text-gray-500">Incomplete</p>
                    </div>
                  </div>
                  <div className="border-t pt-4">
                    <h4 className="font-medium text-gray-900 mb-2">By Game</h4>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-500 border-b">
                          <th className="pb-2">Game</th>
                          <th className="pb-2 text-right">Total</th>
                          <th className="pb-2 text-right">Completed</th>
                          <th className="pb-2 text-right">Avg Duration</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(summary.by_game).map(([game, data]) => (
                          <tr key={game} className="border-b border-gray-100">
                            <td className="py-2 capitalize font-medium">{game}</td>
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

              {reportType === "participants" && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b">
                        <th className="pb-2">Name</th>
                        <th className="pb-2">Email</th>
                        <th className="pb-2">Role</th>
                        <th className="pb-2">Status</th>
                        <th className="pb-2">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.slice(0, 20).map(u => (
                        <tr key={u.id} className="border-b border-gray-100">
                          <td className="py-2 font-medium">{u.full_name || "-"}</td>
                          <td className="py-2">{u.email}</td>
                          <td className="py-2 capitalize">{u.role}</td>
                          <td className="py-2">
                            <span className={u.is_active ? "text-green-600" : "text-red-600"}>
                              {u.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="py-2 text-gray-500">{new Date(u.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {users.length > 20 && <p className="mt-2 text-sm text-gray-500">Showing 20 of {users.length} participants</p>}
                </div>
              )}

              {reportType === "assignments" && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b">
                        <th className="pb-2">Participant</th>
                        <th className="pb-2">Scenario</th>
                        <th className="pb-2">Status</th>
                        <th className="pb-2">Assigned</th>
                        <th className="pb-2">Due</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.slice(0, 20).map(a => (
                        <tr key={a.id} className="border-b border-gray-100">
                          <td className="py-2">{a.participant_id.slice(0, 8)}...</td>
                          <td className="py-2">{a.scenario_id.slice(0, 8)}...</td>
                          <td className="py-2">
                            <span className={`px-2 py-0.5 text-xs rounded-full ${
                              a.status === "completed" ? "bg-green-100 text-green-700" :
                              a.status === "in_progress" ? "bg-blue-100 text-blue-700" :
                              a.status === "assigned" ? "bg-yellow-100 text-yellow-700" :
                              "bg-gray-100 text-gray-700"
                            }`}>
                              {a.status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="py-2">{new Date(a.assigned_at).toLocaleDateString()}</td>
                          <td className="py-2">{a.due_at ? new Date(a.due_at).toLocaleDateString() : "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {assignments.length > 20 && <p className="mt-2 text-sm text-gray-500">Showing 20 of {assignments.length} assignments</p>}
                </div>
              )}

              {reportType === "scenarios" && summary && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b">
                        <th className="pb-2">Name</th>
                        <th className="pb-2">Game</th>
                        <th className="pb-2">Version</th>
                        <th className="pb-2">Total Sessions</th>
                        <th className="pb-2">Completed</th>
                        <th className="pb-2">Avg Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(summary.by_scenario).map(([id, data]) => (
                        <tr key={id} className="border-b border-gray-100">
                          <td className="py-2 font-medium">{data.name}</td>
                          <td className="py-2 capitalize">{data.game_id}</td>
                          <td className="py-2 font-mono">{data.version}</td>
                          <td className="py-2">{data.total_sessions}</td>
                          <td className="py-2 text-green-600">{data.completed_sessions}</td>
                          <td className="py-2">{formatDuration(data.avg_duration_ms)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Export Buttons */}
          <div className="bg-white rounded-lg border shadow-sm p-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Export Report</h3>
            <p className="text-gray-600 mb-4">
              Download the full dataset for the selected report type with current filters applied.
              {includeRawEvents && <span className="text-indigo-600 font-medium"> Raw events included.</span>}
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => handleExport("csv")}
                className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-indigo-700 flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Export as CSV
              </button>
              <button
                onClick={() => handleExport("json")}
                className="bg-gray-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-700 flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Export as JSON
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminReports;