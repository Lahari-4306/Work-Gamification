import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

export function GamificationLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/gamification/login");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">Work Gamification</h1>
            </div>
            <div className="hidden md:flex items-center space-x-8">
              <NavLink
                to="/gamification/dashboard"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:text-gray-900"}`
                }
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/gamification/tasks"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:text-gray-900"}`
                }
              >
                Tasks
              </NavLink>
              {user?.role === "administrator" && (
                <>
                  <NavLink
                    to="/gamification/admin/users"
                    className={({ isActive }) =>
                      `px-3 py-2 rounded-md text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:text-gray-900"}`
                    }
                  >
                    Users
                  </NavLink>
                  <NavLink
                    to="/gamification/admin/assignments"
                    className={({ isActive }) =>
                      `px-3 py-2 rounded-md text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:text-gray-900"}`
                    }
                  >
                    Assignments
                  </NavLink>
                  <NavLink
                    to="/gamification/admin/scenarios"
                    className={({ isActive }) =>
                      `px-3 py-2 rounded-md text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:text-gray-900"}`
                    }
                  >
                    Scenarios
                  </NavLink>
                </>
              )}
              <div className="flex items-center space-x-4">
                {user && (
                  <span className="text-sm text-gray-700">{user.full_name || user.email}</span>
                )}
                <button
                  onClick={handleLogout}
                  className="text-sm text-indigo-600 hover:text-indigo-500 font-medium"
                >
                  Logout
                </button>
              </div>
            </div>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}

export default GamificationLayout;
