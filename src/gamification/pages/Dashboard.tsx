import React from "react";
import { useAuth } from "../context/AuthContext";
import { getMyAssignments, AssignmentOut } from "../../services/api";
import { NavLink } from "react-router-dom";

const statusColors: Record<string, string> = {
  assigned: "bg-yellow-100 text-yellow-800",
  in_progress: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  expired: "bg-gray-100 text-gray-800",
};

const statusLabels: Record<string, string> = {
  assigned: "Not Started",
  in_progress: "In Progress",
  completed: "Completed",
  expired: "Expired",
};

export function Dashboard() {
  const { user } = useAuth();
  const [assignments, setAssignments] = React.useState<AssignmentOut[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    getMyAssignments()
      .then(setAssignments)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load assignments"))
      .finally(() => setLoading(false));
  }, []);


  const canStart = (status: string) => status === "assigned" || status === "in_progress";
  const showResults = (status: string) => status === "completed";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">
          Welcome back, {user?.full_name || "Participant"}.
        </p>
      </div>

      {loading && (
        <div className="bg-white p-6 rounded-lg shadow border">
          <p className="text-gray-600 text-sm text-center">Loading your assignments...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      {!loading && !error && assignments.length === 0 && (
        <div className="bg-white p-6 rounded-lg shadow border">
          <p className="text-gray-600 text-sm text-center">No active tasks at this time.</p>
        </div>
      )}

      {!loading && !error && assignments.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Your Assignments</h2>
          {assignments.map((assignment) => (
            <div key={assignment.id} className="bg-white p-6 rounded-lg shadow border">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex-1">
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
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[assignment.status] || "bg-gray-100 text-gray-800"}`}>
                    {statusLabels[assignment.status] || assignment.status.replace("_", " ")}
                  </span>
                  {canStart(assignment.status) && (
                    <NavLink
                      to={`/gamification/games/grocery/${assignment.id}`}
                      className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                    >
                      Start
                    </NavLink>
                  )}
                  {showResults(assignment.status) && (
                    <NavLink
                      to={`/gamification/results/${assignment.id}`}
                      className="bg-gray-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
                    >
                      View Results
                    </NavLink>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Dashboard;