import { useState, useEffect } from "react";
import { getMyAssignments, AssignmentOut } from "../../services/api";

export function Tasks() {
  const [assignments, setAssignments] = useState<AssignmentOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyAssignments()
      .then(setAssignments)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load assignments"))
      .finally(() => setLoading(false));
  }, []);

  const statusColors: Record<string, string> = {
    assigned: "bg-yellow-100 text-yellow-800",
    in_progress: "bg-blue-100 text-blue-800",
    completed: "bg-green-100 text-green-800",
    expired: "bg-gray-100 text-gray-800",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
        <p className="text-gray-600">Your assigned games and sessions.</p>
      </div>

      {loading && <p className="text-gray-600 text-sm">Loading assignments...</p>}
      {error && <p className="text-red-600 text-sm">{error}</p>}

      {!loading && !error && assignments.length === 0 && (
        <div className="bg-white p-6 rounded-lg shadow border">
          <p className="text-gray-600 text-sm text-center">No active tasks at this time.</p>
        </div>
      )}

      {assignments.length > 0 && (
        <div className="space-y-4">
          {assignments.map((assignment) => (
            <div key={assignment.id} className="bg-white p-6 rounded-lg shadow border">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Scenario Assignment</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Assigned on {new Date(assignment.assigned_at).toLocaleDateString()}
                  </p>
                  {assignment.due_at && (
                    <p className="text-sm text-gray-600">
                      Due: {new Date(assignment.due_at).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[assignment.status] || "bg-gray-100 text-gray-800"}`}>
                  {assignment.status.replace("_", " ")}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Tasks;