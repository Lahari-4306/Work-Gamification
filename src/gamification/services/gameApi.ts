import { getJson, postJson } from "../../services/api";

export interface SessionStartRequest {
  assignment_id: string;
  client_version?: string;
  device_fingerprint_hash?: string;
  consent_version: string;
}

export interface SessionStartResponse {
  session_id: string;
  status: string;
  started_at: string;
}

export interface SessionCompleteRequest {
  status: "completed" | "abandoned";
}

export interface SessionCompleteResponse {
  session_id: string;
  status: string;
  completed_at: string;
}

export interface SessionAbandonRequest {
  reason?: string;
}

export interface SessionOut {
  id: string;
  assignment_id: string;
  participant_id: string;
  scenario_id: string;
  started_at: string | null;
  completed_at: string | null;
  status: string;
  client_version: string | null;
  device_fingerprint_hash: string | null;
  consent_version: string;
  created_at: string;
}

export interface GameEventBase {
  event_id: string;
  event_type: string;
  event_schema_version: string;
  utc_timestamp: string;
  elapsed_ms: number;
  state_json: Record<string, unknown>;
  info_available_json: Record<string, unknown>;
  payload_json: Record<string, unknown>;
}

export interface GameEventBatchCreate {
  events: GameEventBase[];
}

export interface GameEventBatchResponse {
  accepted: number;
  duplicates_rejected: number;
  errors: Array<{
    event_id: string;
    event_type: string;
    errors: Array<{ loc: string[]; msg: string; type: string }>;
  }>;
}

export interface CalculatedFeatureOut {
  id: string;
  session_id: string;
  feature_set_version: string;
  features_json: Record<string, unknown>;
  computed_at: string;
}

export interface ResultOut {
  id: string;
  session_id: string;
  game_id: string;
  scenario_version: string;
  summary_json: Record<string, unknown>;
  status: string;
  finalized_at: string | null;
  finalized_by: string | null;
}

// ============================================================================
// Session Lifecycle
// ============================================================================

export async function startSession(data: SessionStartRequest): Promise<SessionStartResponse> {
  return postJson<SessionStartResponse>("/api/v1/sessions/start", data);
}

export async function getSessions(params?: {
  assignment_id?: string;
  participant_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}): Promise<SessionOut[]> {
  const searchParams = new URLSearchParams();
  if (params?.assignment_id) searchParams.set("assignment_id", params.assignment_id);
  if (params?.participant_id) searchParams.set("participant_id", params.participant_id);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return getJson<SessionOut[]>(`/api/v1/sessions${query}`);
}

export async function getSession(sessionId: string): Promise<SessionOut> {
  return getJson<SessionOut>(`/api/v1/sessions/${sessionId}`);
}

export async function getSessionEvents(sessionId: string, limit = 1000): Promise<GameEventBase[]> {
  return getJson<GameEventBase[]>(`/api/v1/sessions/${sessionId}/events?limit=${limit}`);
}

// ============================================================================
// Event Ingestion
// ============================================================================

export async function ingestEvents(sessionId: string, data: GameEventBatchCreate): Promise<GameEventBatchResponse> {
  return postJson<GameEventBatchResponse>(`/api/v1/sessions/${sessionId}/events`, data);
}

// ============================================================================
// Session Complete / Abandon
// ============================================================================

export async function completeSession(sessionId: string, data: SessionCompleteRequest): Promise<SessionCompleteResponse> {
  return postJson<SessionCompleteResponse>(`/api/v1/sessions/${sessionId}/complete`, data);
}

export async function abandonSession(sessionId: string, data: SessionAbandonRequest): Promise<SessionCompleteResponse> {
  return postJson<SessionCompleteResponse>(`/api/v1/sessions/${sessionId}/abandon`, data);
}

// ============================================================================
// Results & Features
// ============================================================================

export async function getSessionFeatures(sessionId: string): Promise<CalculatedFeatureOut> {
  return getJson<CalculatedFeatureOut>(`/api/v1/sessions/${sessionId}/features`);
}

export async function getSessionResult(sessionId: string): Promise<ResultOut> {
  return getJson<ResultOut>(`/api/v1/sessions/${sessionId}/result`);
}

// ============================================================================
// Client-side Event Queue (localStorage-based, online-first)
// ============================================================================

interface QueuedEventBatch {
  session_id: string;
  events: GameEventBase[];
  timestamp: number;
  retry_count: number;
}

const EVENT_QUEUE_KEY = "gamification_event_queue";

export function getEventQueue(): QueuedEventBatch[] {
  try {
    const stored = localStorage.getItem(EVENT_QUEUE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {
    // ignore
  }
  return [];
}

export function saveEventQueue(queue: QueuedEventBatch[]): void {
  try {
    localStorage.setItem(EVENT_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore (quota exceeded)
  }
}

export function enqueueEvents(sessionId: string, events: GameEventBase[]): void {
  const queue = getEventQueue();
  queue.push({
    session_id: sessionId,
    events,
    timestamp: Date.now(),
    retry_count: 0,
  });
  saveEventQueue(queue);
}

export function clearEventQueue(sessionId: string): void {
  const queue = getEventQueue().filter((batch) => batch.session_id !== sessionId);
  saveEventQueue(queue);
}

export async function flushEventQueue(): Promise<void> {
  const queue = getEventQueue();
  if (queue.length === 0) return;

  const remaining: QueuedEventBatch[] = [];

  for (const batch of queue) {
    try {
      const response = await ingestEvents(batch.session_id, { events: batch.events });
      if (response.accepted > 0 || response.duplicates_rejected > 0) {
        // Success - don't re-queue
        continue;
      }
      // If errors but some accepted, we could handle partial success
      // For now, if any errors, re-queue for retry
      if (response.errors.length > 0) {
        throw new Error("Validation errors");
      }
    } catch (error) {
      // Re-queue with incremented retry count
      if (batch.retry_count < 10) {
        remaining.push({
          ...batch,
          retry_count: batch.retry_count + 1,
          timestamp: Date.now(),
        });
      }
      // Max retries exceeded - drop the batch (could notify user)
    }
  }

  saveEventQueue(remaining);
}

// Retry with exponential backoff
export function scheduleFlush(): void {
  const queue = getEventQueue();
  if (queue.length === 0) return;

  const batch = queue[0];
  const baseDelay = Math.min(1000 * Math.pow(2, batch.retry_count), 30000);
  const jitter = baseDelay * 0.25 * (Math.random() * 2 - 1);
  const delay = Math.max(1000, baseDelay + jitter);

  setTimeout(async () => {
    await flushEventQueue();
    scheduleFlush();
  }, delay);
}

// Initialize periodic flush
export function initEventQueue(): void {
  // Flush on page load
  flushEventQueue();
  // Schedule periodic retries
  scheduleFlush();
  // Flush on visibility change (tab becomes visible)
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      flushEventQueue();
    }
  });
  // Flush on online event
  window.addEventListener("online", () => {
    flushEventQueue();
  });
}