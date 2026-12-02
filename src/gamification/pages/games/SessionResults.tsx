import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  RadialBarChart, RadialBar
} from "recharts";
import { getSessionResult, getSessionFeatures, getSessions } from "../../../services/api";
import { format } from "date-fns";

interface FeatureData {
  name: string;
  value: number | null;
  description: string;
  category: string;
  unit: string;
  higher_is_better: boolean;
}

interface ResultData {
  session_id: string;
  game_id: string;
  scenario_version: string;
  summary_json: Record<string, unknown>;
  status: string;
  finalized_at: string | null;
  finalized_by: string | null;
}

const INDICATORS: FeatureData[] = [
  // Grocery Game Indicators
  { name: "trips_completed", value: null, description: "Number of trips completed (max 3)", category: "Grocery", unit: "trips", higher_is_better: true },
  { name: "requirements_met_rate", value: null, description: "Percentage of trip requirements met", category: "Grocery", unit: "%", higher_is_better: true },
  { name: "total_cost", value: null, description: "Total cost across all trips", category: "Grocery", unit: "$", higher_is_better: false },
  { name: "cost_efficiency", value: null, description: "Cost vs. optimal budget ratio", category: "Grocery", unit: "ratio", higher_is_better: false },
  { name: "avg_quality_score", value: null, description: "Average quality score of selected products", category: "Grocery", unit: "/100", higher_is_better: true },
  { name: "price_optimality", value: null, description: "How close prices are to minimum available", category: "Grocery", unit: "%", higher_is_better: true },
  { name: "freshness_score", value: null, description: "Average freshness of selected products", category: "Grocery", unit: "days", higher_is_better: true },
  { name: "trip_time_efficiency", value: null, description: "Time used vs. time available per trip", category: "Grocery", unit: "%", higher_is_better: false },
  { name: "cart_turnover_rate", value: null, description: "Items added/removed per trip", category: "Grocery", unit: "actions/trip", higher_is_better: false },
  { name: "inspection_rate", value: null, description: "Products inspected before adding to cart", category: "Grocery", unit: "%", higher_is_better: true },

  // Watch Game Indicators
  { name: "contacts_classified", value: null, description: "Total contacts classified correctly", category: "Watch", unit: "contacts", higher_is_better: true },
  { name: "classification_accuracy", value: null, description: "Percentage of correct classifications", category: "Watch", unit: "%", higher_is_better: true },
  { name: "avg_response_time_ms", value: null, description: "Average time to respond to contacts", category: "Watch", unit: "ms", higher_is_better: false },
  { name: "standing_order_compliance", value: null, description: "Compliance with standing orders", category: "Watch", unit: "%", higher_is_better: true },
  { name: "threat_response_rate", value: null, description: "Hostile contacts correctly alarmed", category: "Watch", unit: "%", higher_is_better: true },
];

const CATEGORY_COLORS = {
  Grocery: "#6366f1", // indigo
  Watch: "#10b981",   // emerald
};

const formatValue = (value: number | null, unit: string): string => {
  if (value === null || value === undefined) return "N/A";
  if (unit === "%") return `${value.toFixed(1)}%`;
  if (unit === "$") return `$${value.toFixed(2)}`;
  if (unit === "ratio") return value.toFixed(2);
  if (unit === "/100") return `${value.toFixed(1)}/100`;
  if (unit === "days") return `${value.toFixed(1)} days`;
  if (unit === "ms") return `${value.toFixed(0)} ms`;
  if (unit === "trips") return `${value.toFixed(0)} trips`;
  if (unit === "contacts") return `${value.toFixed(0)} contacts`;
  if (unit === "actions/trip") return value.toFixed(1);
  return value.toFixed(1);
};

interface SessionResultsProps {
  assignmentId?: string;
  sessionId?: string;
}

export function SessionResults({ assignmentId, sessionId: propsSessionId }: SessionResultsProps) {
  const { sessionId: paramSessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const sessionId = propsSessionId || paramSessionId;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResultData | null>(null);
  const [features, setFeatures] = useState<FeatureData[]>(INDICATORS);

  useEffect(() => {
    if (!sessionId) {
      // Try to get from assignment
      if (assignmentId) {
        loadFromAssignment(assignmentId);
      } else {
        setError("No session or assignment ID provided");
        setLoading(false);
      }
      return;
    }

    loadSessionData(sessionId);
  }, [sessionId, assignmentId]);

  const loadFromAssignment = async (assignmentId: string) => {
    try {
      const sessions = await getSessions({ assignment_id: assignmentId, status: "completed" });
      if (sessions.length > 0) {
        loadSessionData(sessions[0].id);
      } else {
        setError("No completed sessions found for this assignment");
        setLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sessions");
      setLoading(false);
    }
  };

  const loadSessionData = async (id: string) => {
    try {
      const [resultData, featuresData] = await Promise.all([
        getSessionResult(id),
        getSessionFeatures(id),
      ]);

      setResult(resultData);

      // Merge features with indicators
      const featureValues = (featuresData.features_json || {}) as Record<string, number | null>;
      const updatedIndicators = INDICATORS.map(indicator => ({
        ...indicator,
        value: featureValues[indicator.name] ?? null,
      }));
      setFeatures(updatedIndicators);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load session data");
    } finally {
      setLoading(false);
    }
  };

  const getGameIndicators = (gameId: string) => {
    return features.filter(f => f.category === (gameId === "grocery" ? "Grocery" : "Watch"));
  };

  const gameId = result?.game_id || "grocery";
  const gameIndicators = getGameIndicators(gameId);
  const validIndicators = gameIndicators.filter(i => i.value !== null);
  const naIndicators = gameIndicators.filter(i => i.value === null);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow border max-w-md text-center">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Error</h2>
          <p className="text-gray-600">{error}</p>
          <button
            onClick={() => navigate("/gamification/dashboard")}
            className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow border max-w-md text-center">
          <h2 className="text-xl font-semibold text-gray-600 mb-2">No Results Available</h2>
          <p className="text-gray-500">This session hasn't been completed yet.</p>
        </div>
      </div>
    );
  }

  const completedAt = result.finalized_at ? format(new Date(result.finalized_at), "PPpp") : "Not finalized";
  const statusColor = result.status === "finalized" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800";

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Session Results</h1>
            <p className="text-gray-600">{gameId === "grocery" ? "Grocery Planning Game" : "The Watch Game"}</p>
          </div>
          <div className="flex items-center gap-4">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColor}`}>
              {result.status}
            </span>
            <span className="text-sm text-gray-500">Finalized: {completedAt}</span>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-lg shadow border">
            <p className="text-sm text-gray-500">Session ID</p>
            <p className="font-mono text-sm text-gray-900 mt-1 break-all">{result.session_id}</p>
          </div>
          <div className="bg-white p-5 rounded-lg shadow border">
            <p className="text-sm text-gray-500">Game</p>
            <p className="font-medium text-gray-900 mt-1 capitalize">{gameId}</p>
          </div>
          <div className="bg-white p-5 rounded-lg shadow border">
            <p className="text-sm text-gray-500">Scenario Version</p>
            <p className="font-medium text-gray-900 mt-1">{result.scenario_version}</p>
          </div>
          <div className="bg-white p-5 rounded-lg shadow border">
            <p className="text-sm text-gray-500">Indicators Calculated</p>
            <p className="font-bold text-2xl text-indigo-600 mt-1">{validIndicators.length} / {gameIndicators.length}</p>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Charts - Left 2/3 */}
          <div className="lg:col-span-2 space-y-6">
            {/* Bar Chart: All Indicators */}
            {validIndicators.length > 0 && (
              <div className="bg-white rounded-lg border shadow-sm p-5">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Indicators</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={validIndicators.map(i => ({
                      name: i.name.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
                      value: i.value as number,
                      higherIsBetter: i.higher_is_better,
                      unit: i.unit,
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        type="category"
                        dataKey="name"
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        tickFormatter={(value) => value.toFixed(1)}
                        tick={{ fontSize: 11 }}
                        axisLine={false}
                      />
                      <Tooltip
                        formatter={(value: any, name: any) => [formatValue(value ?? 0, validIndicators.find(i => i.name.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()) === name)?.unit || ""), String(name)]}
                        labelFormatter={(label: any) => String(label)}
                      />
                      <Legend />
                      <Bar
                        dataKey="value"
                        radius={[4, 4, 0, 0]}
                        fill="#6366f1"
                      >
                        {validIndicators.map((indicator, index) => (
                          <Cell key={index} fill={indicator.higher_is_better ? "#6366f1" : "#f59e0b"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-gray-500 mt-3 text-center">
                  Green = Higher is better • Amber = Lower is better
                </p>
              </div>
            )}

            {/* Radial Charts for Key Metrics */}
            {validIndicators.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {validIndicators.slice(0, 4).map((indicator) => (
                  <div key={indicator.name} className="bg-white rounded-lg border shadow-sm p-5">
                    <h4 className="text-sm font-semibold text-gray-900 mb-3 text-center">
                      {indicator.name.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                    </h4>
                    <div className="h-40 flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" data={[{ value: indicator.value as number }]}>
                          <RadialBar
                            background={{ fill: "#e5e7eb" }}
                            dataKey="value"
                            stroke={CATEGORY_COLORS[indicator.category as keyof typeof CATEGORY_COLORS] || "#6366f1"}
                            strokeWidth={12}
                          />
                        </RadialBarChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 text-center mt-2">
                      {formatValue(indicator.value, indicator.unit)}
                    </p>
                    <p className="text-xs text-gray-500 text-center mt-1">{indicator.description}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Session Summary JSON */}
            {result.summary_json && Object.keys(result.summary_json).length > 0 && (
              <div className="bg-white rounded-lg border shadow-sm p-5">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Full Results Data</h3>
                <pre className="bg-gray-50 p-4 rounded-lg text-xs text-gray-700 overflow-x-auto max-h-64">
                  {JSON.stringify(result.summary_json, null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* Indicators List - Right 1/3 */}
          <div className="space-y-6">
            {/* Valid Indicators */}
            <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b bg-gray-50">
                <h3 className="font-semibold text-gray-900">Calculated Indicators ({validIndicators.length})</h3>
              </div>
              <div className="divide-y">
                {validIndicators.map((indicator) => (
                  <div key={indicator.name} className="p-4 hover:bg-gray-50">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 text-sm">
                          {indicator.name.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{indicator.description}</p>
                        <span className={`inline-flex items-center px-1.5 py-0.5 mt-1 text-xs font-medium rounded ${indicator.category === "Grocery" ? "bg-indigo-100 text-indigo-700" : "bg-emerald-100 text-emerald-700"}`}>
                          {indicator.category}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-gray-900">
                          {formatValue(indicator.value, indicator.unit)}
                        </p>
                        <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${
                          indicator.higher_is_better ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                        }`}>
                          {indicator.higher_is_better ? "↑ Higher better" : "↓ Lower better"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* N/A Indicators */}
            {naIndicators.length > 0 && (
              <div className="bg-white rounded-lg border shadow-sm">
                <div className="p-4 border-b bg-gray-50">
                  <h3 className="font-semibold text-gray-900">Insufficient Data ({naIndicators.length})</h3>
                </div>
                <div className="p-4 divide-y">
                  {naIndicators.map((indicator) => (
                    <div key={indicator.name} className="py-2">
                      <p className="font-medium text-gray-500 text-sm">
                        {indicator.name.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                      </p>
                      <p className="text-xs text-gray-400">{indicator.description}</p>
                      <span className="inline-flex items-center px-1.5 py-0.5 mt-1 text-xs font-medium rounded bg-gray-100 text-gray-500">
                        N/A - Incomplete session
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex items-center justify-end gap-4">
          <button
            onClick={() => navigate("/gamification/dashboard")}
            className="bg-white text-gray-700 px-4 py-2 rounded-lg font-medium border hover:bg-gray-50"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

export default SessionResults;