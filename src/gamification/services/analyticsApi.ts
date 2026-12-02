import { apiRequest, getJson } from "../../services/api";

export interface AnalyticsSummaryResponse {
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

export interface ExportRequest {
  game_id?: string;
  scenario_id?: string;
  participant_id?: string;
  date_from?: string;
  date_to?: string;
  format: "csv" | "json";
  include_raw_events?: boolean;
}

export interface GameAnalyticsResponse {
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

export async function getAnalyticsSummary(params?: {
  game_id?: string;
  scenario_id?: string;
  participant_id?: string;
  date_from?: string;
  date_to?: string;
}): Promise<AnalyticsSummaryResponse> {
  const searchParams = new URLSearchParams();
  if (params?.game_id) searchParams.set("game_id", params.game_id);
  if (params?.scenario_id) searchParams.set("scenario_id", params.scenario_id);
  if (params?.participant_id) searchParams.set("participant_id", params.participant_id);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return getJson<AnalyticsSummaryResponse>(`/api/v1/admin/analytics/summary${query}`);
}

export async function exportCsv(params?: ExportRequest): Promise<Blob> {
  const searchParams = new URLSearchParams();
  if (params?.game_id) searchParams.set("game_id", params.game_id);
  if (params?.scenario_id) searchParams.set("scenario_id", params.scenario_id);
  if (params?.participant_id) searchParams.set("participant_id", params.participant_id);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  if (params?.include_raw_events) searchParams.set("include_raw_events", "true");
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";

  const response = await apiRequest(`/api/v1/admin/exports/csv${query}`, { method: "GET" });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(errorBody.detail || `Request failed with status ${response.status}`);
  }
  return response.blob();
}

export async function exportJson(params?: ExportRequest): Promise<Blob> {
  const searchParams = new URLSearchParams();
  if (params?.game_id) searchParams.set("game_id", params.game_id);
  if (params?.scenario_id) searchParams.set("scenario_id", params.scenario_id);
  if (params?.participant_id) searchParams.set("participant_id", params.participant_id);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  if (params?.include_raw_events) searchParams.set("include_raw_events", "true");
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";

  const response = await apiRequest(`/api/v1/admin/exports/json${query}`, { method: "GET" });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(errorBody.detail || `Request failed with status ${response.status}`);
  }
  return response.blob();
}

export async function getGameAnalytics(
  gameId: string,
  params?: { scenario_id?: string; date_from?: string; date_to?: string }
): Promise<GameAnalyticsResponse> {
  const searchParams = new URLSearchParams();
  if (params?.scenario_id) searchParams.set("scenario_id", params.scenario_id);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return getJson<GameAnalyticsResponse>(`/api/v1/admin/analytics/game/${gameId}${query}`);
}