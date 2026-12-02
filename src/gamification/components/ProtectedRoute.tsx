import { Navigate, useLocation } from "react-router-dom";

interface ProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: string[];
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const location = useLocation();
  const token = localStorage.getItem("access_token");

  if (!token) {
    return <Navigate to="/gamification/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

interface RoleProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

export function RoleProtectedRoute({ children }: RoleProtectedRouteProps) {
  const location = useLocation();
  const token = localStorage.getItem("access_token");

  if (!token) {
    return <Navigate to="/gamification/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export function AdminOnlyRoute({ children }: { children: React.ReactNode }) {
  return <RoleProtectedRoute allowedRoles={["administrator"]}>{children}</RoleProtectedRoute>;
}

export function ParticipantOnlyRoute({ children }: { children: React.ReactNode }) {
  return <RoleProtectedRoute allowedRoles={["participant"]}>{children}</RoleProtectedRoute>;
}