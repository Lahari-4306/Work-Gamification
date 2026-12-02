export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export interface ApiError {
  detail: string;
  status_code?: number;
}

// Auth-related types
export interface User {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
  last_login_at: string | null;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}

export interface RegisterData {
  full_name: string;
  email: string;
  password: string;
  password_confirm: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface ConsentAccept {
  version: string;
}

export interface ConsentOut {
  version: string;
  accepted_at: string;
}

export interface PasswordChangeData {
  current_password: string;
  new_password: string;
  new_password_confirm: string;
}

export interface ScenarioOut {
  id: string;
  game_id: string;
  version: string;
  name: string;
  definition_json: Record<string, unknown>;
  scoring_rules_json: Record<string, unknown>;
  created_by: string;
  created_at: string;
  is_active: boolean;
}

export interface AssignmentOut {
  id: string;
  participant_id: string;
  scenario_id: string;
  assigned_by: string;
  assigned_at: string;
  due_at: string | null;
  status: string;
}

export interface ScenarioDefinitionOut {
  id: string;
  game_id: string;
  version: string;
  name: string;
  definition_json: Record<string, unknown>;
  scoring_rules_json: Record<string, unknown>;
}

export function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("access_token");
  if (token) {
    return { "Authorization": `Bearer ${token}` };
  }
  return {};
}

export async function apiRequest(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const url = `${API_BASE_URL}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...getAuthHeaders(),
    ...(options.headers as Record<string, string>),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  return response;
}

export async function getJson<T>(path: string): Promise<T> {
  const response = await apiRequest(path, { method: "GET" });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(errorBody.detail || `Request failed with status ${response.status}`);
  }
  return response.json();
}

export async function postJson<T>(path: string, data: unknown): Promise<T> {
  const response = await apiRequest(path, {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(errorBody.detail || `Request failed with status ${response.status}`);
  }
  return response.json();
}

export async function patchJson<T>(path: string, data: unknown): Promise<T> {
  const response = await apiRequest(path, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(errorBody.detail || `Request failed with status ${response.status}`);
  }
  return response.json();
}

export async function healthCheck(): Promise<{ status: string }> {
  return getJson<{ status: string }>("/health");
}

// Auth API
export async function register(data: RegisterData): Promise<TokenResponse> {
  return postJson<TokenResponse>("/api/v1/auth/register", data);
}

export async function login(data: LoginData): Promise<TokenResponse> {
  return postJson<TokenResponse>("/api/v1/auth/login", data);
}

export async function refreshToken(refreshToken: string): Promise<TokenResponse> {
  return postJson<TokenResponse>("/api/v1/auth/refresh", { refresh_token: refreshToken });
}

export async function logout(): Promise<void> {
  await postJson("/api/v1/auth/logout", {});
}

export async function getMe(): Promise<User> {
  return getJson<User>("/api/v1/auth/me");
}

export async function updateMe(data: Partial<User>): Promise<User> {
  return patchJson<User>("/api/v1/auth/me", data);
}

export async function changePassword(data: PasswordChangeData): Promise<void> {
  await postJson("/api/v1/auth/password", data);
}

export async function getConsent(): Promise<ConsentOut> {
  return getJson<ConsentOut>("/api/v1/consent");
}

export async function acceptConsent(data: ConsentAccept): Promise<ConsentOut> {
  return postJson<ConsentOut>("/api/v1/consent", data);
}

// Assignments
export async function getMyAssignments(): Promise<AssignmentOut[]> {
  return getJson<AssignmentOut[]>("/api/v1/assignments/my");
}

export async function getAssignment(assignmentId: string): Promise<AssignmentOut> {
  return getJson<AssignmentOut>(`/api/v1/assignments/${assignmentId}`);
}

export async function updateMyAssignment(assignmentId: string, data: { status: string }): Promise<AssignmentOut> {
  return patchJson<AssignmentOut>(`/api/v1/assignments/${assignmentId}`, data);
}

export async function getScenarioDefinition(scenarioId: string): Promise<ScenarioDefinitionOut> {
  return getJson<ScenarioDefinitionOut>(`/api/v1/scenarios/${scenarioId}/definition`);
}

// Admin API
export async function adminListUsers(page = 1, pageSize = 50): Promise<{ items: User[]; total: number }> {
  return getJson(`/api/v1/admin/users?page=${page}&page_size=${pageSize}`);
}

export async function adminGetUser(userId: string): Promise<User> {
  return getJson<User>(`/api/v1/admin/users/${userId}`);
}

export async function adminUpdateUser(userId: string, data: Partial<User>): Promise<User> {
  return patchJson<User>(`/api/v1/admin/users/${userId}`, data);
}

export async function adminResetPassword(userId: string): Promise<{ temporary_password: string }> {
  return postJson<{ temporary_password: string }>(`/api/v1/admin/users/${userId}/reset-password`, {});
}

export async function adminCreateAssignment(data: { participant_id: string; scenario_id: string; due_at?: string }): Promise<AssignmentOut> {
  return postJson<AssignmentOut>("/api/v1/admin/assignments", data);
}

export async function adminListAssignments(): Promise<AssignmentOut[]> {
  return getJson<AssignmentOut[]>("/api/v1/admin/assignments");
}

export async function adminGetAssignment(assignmentId: string): Promise<AssignmentOut> {
  return getJson<AssignmentOut>(`/api/v1/admin/assignments/${assignmentId}`);
}

export async function adminUpdateAssignment(assignmentId: string, data: Partial<AssignmentOut>): Promise<AssignmentOut> {
  return patchJson<AssignmentOut>(`/api/v1/admin/assignments/${assignmentId}`, data);
}

export async function adminDeleteAssignment(assignmentId: string): Promise<void> {
  await apiRequest(`/api/v1/admin/assignments/${assignmentId}`, { method: "DELETE" });
}

export async function adminCreateScenario(data: Partial<ScenarioOut>): Promise<ScenarioOut> {
  return postJson<ScenarioOut>("/api/v1/admin/scenarios", data);
}

export async function adminListScenarios(): Promise<ScenarioOut[]> {
  return getJson<ScenarioOut[]>("/api/v1/admin/scenarios");
}

export async function adminGetScenario(scenarioId: string): Promise<ScenarioOut> {
  return getJson<ScenarioOut>(`/api/v1/admin/scenarios/${scenarioId}`);
}

export async function adminUpdateScenario(scenarioId: string, data: Partial<ScenarioOut>): Promise<ScenarioOut> {
  return patchJson<ScenarioOut>(`/api/v1/admin/scenarios/${scenarioId}`, data);
}

// Game API
export * from "../gamification/services/gameApi";

// Analytics API
export * from "../gamification/services/analyticsApi";