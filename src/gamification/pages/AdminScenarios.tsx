import { useState, useEffect } from "react";
import { adminListScenarios, ScenarioOut } from "../../services/api";

export function AdminScenarios() {
  const [scenarios, setScenarios] = useState<ScenarioOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminListScenarios()
      .then(setScenarios)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load scenarios"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Scenario Management</h1>
        <p className="text-gray-600">View game scenarios available for assignment.</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">{error}</div>}

      {loading ? (
        <p className="text-gray-600 text-sm">Loading scenarios...</p>
      ) : scenarios.length === 0 ? (
        <div className="bg-white p-6 rounded-lg shadow border">
          <p className="text-gray-600 text-sm text-center">No scenarios configured yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {scenarios.map((scenario) => (
            <div key={scenario.id} className="bg-white p-6 rounded-lg shadow border">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{scenario.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {scenario.game_id} — v{scenario.version}
                  </p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${scenario.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}`}>
                  {scenario.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminScenarios;