import { useState, useEffect } from "react";
import { adminListAssignments, adminDeleteAssignment, adminUpdateAssignment, AssignmentOut } from "../../services/api";

export function AdminAssignments() {
  const [assignments, setAssignments] = useState<AssignmentOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    loadAssignments();
  }, []);

  const loadAssignments = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminListAssignments();
      setAssignments(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load assignments");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (assignment: AssignmentOut) => {
    if (!window.confirm("Delete this assignment? This cannot be undone.")) return;
    setError(null);
    setSuccessMessage(null);
    try {
      await adminDeleteAssignment(assignment.id);
      setAssignments(assignments.filter((a) => a.id !== assignment.id));
      setSuccessMessage("Assignment deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete assignment");
    }
  };

  const handleStatusChange = async (assignment: AssignmentOut, newStatus: string) => {
    setError(null);
    setSuccessMessage(null);
    try {
      const updated = await adminUpdateAssignment(assignment.id, { status: newStatus });
      setAssignments(assignments.map((a) => (a.id === assignment.id ? updated : a)));
      setSuccessMessage(`Assignment status updated to ${newStatus}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update assignment");
    }
  };

  const statusColors: Record<string, string> = {
    assigned: "bg-yellow-100 text-yellow-800",
    in_progress: "bg-blue-100 text-blue-800",
    completed: "bg-green-100 text-green-800",
    expired: "bg-gray-100 text-gray-800",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Assignment Management</h1>
        <p className="text-gray-600">View and manage all game assignments.</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">{error}</div>}
      {successMessage && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md text-sm">{successMessage}</div>}

      {loading ? (
        <p className="text-gray-600 text-sm">Loading assignments...</p>
      ) : assignments.length === 0 ? (
        <div className="bg-white p-6 rounded-lg shadow border">
          <p className="text-gray-600 text-sm text-center">No assignments found.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow border overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Participant ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Scenario ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {assignments.map((assignment) => (
                <tr key={assignment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 font-mono">{assignment.id.slice(0, 8)}...</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{assignment.participant_id.slice(0, 8)}...</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{assignment.scenario_id.slice(0, 8)}...</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(assignment.assigned_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <select
                      value={assignment.status}
                      onChange={(e) => handleStatusChange(assignment, e.target.value)}
                      className={`px-2 py-1 text-xs font-semibold rounded-full border-0 ${statusColors[assignment.status] || "bg-gray-100 text-gray-800"}`}
                    >
                      <option value="assigned">Assigned</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="expired">Expired</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleDelete(assignment)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminAssignments;