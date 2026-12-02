import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { startSession, ingestEvents, completeSession, getScenarioDefinition, getMyAssignments } from "../../../services/api";
import { initEventQueue, enqueueEvents } from "../../services/gameApi";
import { Monitor } from "../../components/games/Monitor";
import { ContactDetail } from "../../components/games/ContactDetail";
import { StandingOrdersBanner } from "../../components/games/StandingOrdersBanner";
import { ResponseButtons } from "../../components/games/ResponseButtons";

interface Contact {
  id: string;
  call_sign: string;
  bearing: number;
  range_km: number;
  altitude_ft: number;
  speed_kts: number;
  heading: number;
  classification: "friendly" | "hostile" | "unknown";
  is_emergency: boolean;
  metadata?: Record<string, unknown>;
}

interface StandingOrder {
  id: string;
  name: string;
  trigger: string;
  action: string;
  priority: number;
  is_active: boolean;
}

interface GameEvent {
  event_id: string;
  event_type: string;
  event_schema_version: string;
  utc_timestamp: string;
  elapsed_ms: number;
  state_json: Record<string, unknown>;
  info_available_json: Record<string, unknown>;
  payload_json: Record<string, unknown>;
}

interface ScenarioDefinition {
  id: string;
  game_id: string;
  version: string;
  name: string;
  definition_json: {
    duration_minutes: number;
    max_range_km: number;
    contacts: Contact[];
    standing_orders: StandingOrder[];
    phases: {
      approach: number;
      identification: number;
      engagement: number;
      post_engagement: number;
    };
  } & Record<string, unknown>;
  scoring_rules_json: Record<string, unknown>;
}

interface SessionState {
  contacts: Contact[];
  standing_orders: StandingOrder[];
  selected_contact_id: string | null;
  responding_contact_id: string | null;
  current_phase: "approach" | "identification" | "engagement" | "post_engagement";
  phase_start_time: number;
  phase_duration_ms: number;
  time_remaining_ms: number;
  session_completed: boolean;
  correct_responses: Record<string, "allow" | "challenge" | "alarm">;
  showed_results: Record<string, boolean>;
}

export function WatchGame() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<ScenarioDefinition | null>(null);
  const [session, setSession] = useState<SessionState | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [responding, setResponding] = useState(false);

  // Timer for elapsed time
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedMs(prev => prev + 1000);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Initialize session and load scenario
  useEffect(() => {
    if (!assignmentId) {
      setError("No assignment ID provided");
      setLoading(false);
      return;
    }

    const initialize = async () => {
      try {
        // Load scenario definition first
        const assignmentResponse = await getMyAssignments();
        const assignment = assignmentResponse.find(a => a.id === assignmentId);
        if (!assignment) {
          setError("Assignment not found");
          return;
        }

        const scenarioDef = await getScenarioDefinition(assignment.scenario_id);
        setScenario(scenarioDef as ScenarioDefinition);

        // Start session
        const sessionResponse = await startSession({
          assignment_id: assignmentId,
          client_version: "1.0.0",
          device_fingerprint_hash: "web",
          consent_version: "1.0",
        });
        setSessionId(sessionResponse.session_id);
        initEventQueue();

        // Initialize session state from scenario
        const def = scenarioDef.definition_json as ScenarioDefinition["definition_json"];
        const initialState: SessionState = {
          contacts: def.contacts || [],
          standing_orders: def.standing_orders || [],
          selected_contact_id: null,
          responding_contact_id: null,
          current_phase: "approach",
          phase_start_time: Date.now(),
          phase_duration_ms: (def.phases?.approach || 3) * 60 * 1000,
          time_remaining_ms: (def.duration_minutes || 12) * 60 * 1000,
          session_completed: false,
          correct_responses: {},
          showed_results: {},
        };
        setSession(initialState);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to initialize game");
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, [assignmentId]);

  // Timer for session and phase time remaining
  useEffect(() => {
    if (!session || session.session_completed) return;

    const interval = setInterval(() => {
      setSession(prev => {
        if (!prev || prev.session_completed) return prev;

        const newTimeRemaining = Math.max(0, prev.time_remaining_ms - 1000);
        const basePhaseDuration = Math.max(0, prev.phase_duration_ms - 1000);

        // Auto-advance phase
        let newPhase = prev.current_phase;
        let newPhaseDuration = basePhaseDuration;
        let newPhaseStart = prev.phase_start_time;

        if (newPhaseDuration <= 0) {
          switch (prev.current_phase) {
            case "approach":
              newPhase = "identification";
              newPhaseDuration = (scenario?.definition_json.phases?.identification || 3) * 60 * 1000;
              break;
            case "identification":
              newPhase = "engagement";
              newPhaseDuration = (scenario?.definition_json.phases?.engagement || 4) * 60 * 1000;
              break;
            case "engagement":
              newPhase = "post_engagement";
              newPhaseDuration = (scenario?.definition_json.phases?.post_engagement || 2) * 60 * 1000;
              break;
            case "post_engagement":
              newPhase = "post_engagement"; // Stay in final phase
              break;
          }
          newPhaseStart = Date.now();
        }

        // Auto-complete session when time expires
        if (newTimeRemaining <= 0) {
          return { ...prev, time_remaining_ms: 0, session_completed: true };
        }

        return {
          ...prev,
          time_remaining_ms: newTimeRemaining,
          phase_duration_ms: newPhaseDuration,
          current_phase: newPhase,
          phase_start_time: newPhaseStart,
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [session, scenario]);

  // Send events to server
  const sendEvents = useCallback(async (events: GameEvent[]) => {
    if (!sessionId) return;
    try {
      await ingestEvents(sessionId, { events });
    } catch (err) {
      console.error("Failed to send events:", err);
      enqueueEvents(sessionId, events);
    }
  }, [sessionId]);

  // Select contact
  const handleSelectContact = useCallback((contactId: string | null) => {
    setSession(prev => prev ? { ...prev, selected_contact_id: contactId } : null);

    if (sessionId && contactId) {
      const event: GameEvent = {
        event_id: crypto.randomUUID(),
        event_type: "contact_selected",
        event_schema_version: "1.0.0",
        utc_timestamp: new Date().toISOString(),
        elapsed_ms: elapsedMs,
        state_json: { phase: session?.current_phase },
        info_available_json: { contact_id: contactId },
        payload_json: { contact_id: contactId },
      };
      sendEvents([event]);
    }
  }, [sessionId, elapsedMs, session?.current_phase, sendEvents]);

  // Handle responses
  const handleResponse = useCallback(async (response: "allow" | "challenge" | "alarm") => {
    if (!session || !sessionId || !session.selected_contact_id || responding) return;

    const contact = session.contacts.find(c => c.id === session.selected_contact_id);
    if (!contact) return;

    setResponding(true);
    setSession(prev => prev ? { ...prev, responding_contact_id: session.selected_contact_id } : null);

    try {
      // Determine correct response based on classification
      let correctResponse: "allow" | "challenge" | "alarm";
      switch (contact.classification) {
        case "friendly": correctResponse = "allow"; break;
        case "hostile": correctResponse = "alarm"; break;
        case "unknown": correctResponse = "challenge"; break;
        default: correctResponse = "challenge";
      }

      const isCorrect = response === correctResponse;

      // Send response event
      const event: GameEvent = {
        event_id: crypto.randomUUID(),
        event_type: "contact_response",
        event_schema_version: "1.0.0",
        utc_timestamp: new Date().toISOString(),
        elapsed_ms: elapsedMs,
        state_json: { phase: session.current_phase },
        info_available_json: { contact_id: contact.id, classification: contact.classification },
        payload_json: { contact_id: contact.id, response, correct: isCorrect, correct_response: correctResponse },
      };
      await sendEvents([event]);

      // Show result for 3 seconds
      setSession(prev => prev ? {
        ...prev,
        correct_responses: { ...prev.correct_responses, [contact.id]: correctResponse },
        showed_results: { ...prev.showed_results, [contact.id]: true },
      } : null);

      setTimeout(() => {
        setSession(prev => prev ? {
          ...prev,
          responding_contact_id: null,
          showed_results: { ...prev.showed_results, [contact.id]: false },
        } : null);
        setResponding(false);
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send response");
      setResponding(false);
      setSession(prev => prev ? { ...prev, responding_contact_id: null } : null);
    }
  }, [session, sessionId, elapsedMs, sendEvents, responding]);

  // Complete session
  const handleCompleteSession = useCallback(async () => {
    if (!sessionId) return;
    try {
      await completeSession(sessionId, { status: "completed" });
      navigate(`/gamification/results/${assignmentId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete session");
    }
  }, [sessionId, assignmentId, navigate]);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="bg-gray-800 p-8 rounded-lg shadow border border-gray-700 max-w-md text-center">
          <h2 className="text-xl font-semibold text-red-400 mb-2">Error</h2>
          <p className="text-gray-400">{error}</p>
          <button
            onClick={() => navigate("/gamification/dashboard")}
            className="mt-4 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!session || !scenario) {
    return null;
  }

  const selectedContact = session.contacts.find(c => c.id === session.selected_contact_id) || null;
  const showResult = selectedContact ? session.showed_results[selectedContact.id] === true : false;
  const correctResponse = selectedContact ? (session.correct_responses[selectedContact.id] ?? null) : null;
  const phaseProgress = Math.max(0, Math.min(100, ((session.phase_duration_ms) / ((scenario.definition_json.phases?.[session.current_phase] || 3) * 60 * 1000)) * 100));

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{scenario.name}</h1>
            <p className="text-gray-400">The Watch Game • Air Defense Simulation</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Time Remaining</p>
              <p className={`font-mono text-xl font-bold ${session.time_remaining_ms < 60000 ? "text-red-400" : "text-green-400"}`}>
                {formatTime(session.time_remaining_ms)}
              </p>
            </div>
          </div>
        </div>

        {/* Phase indicator */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-4">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                session.current_phase === "approach" ? "bg-blue-500/20 text-blue-400 border border-blue-500/50" :
                session.current_phase === "identification" ? "bg-amber-500/20 text-amber-400 border border-amber-500/50" :
                session.current_phase === "engagement" ? "bg-red-500/20 text-red-400 border border-red-500/50" :
                "bg-green-500/20 text-green-400 border border-green-500/50"
              }`}>
                {session.current_phase.toUpperCase()}
              </span>
              <span className="text-sm text-gray-400">Phase</span>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Phase Time</p>
              <p className="font-mono text-lg font-bold text-gray-300">{formatTime(session.phase_duration_ms)}</p>
            </div>
          </div>
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-400 transition-all duration-1000"
              style={{ width: `${phaseProgress}%` }}
            />
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Monitor */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="w-full max-w-md">
              <Monitor
                contacts={session.contacts}
                selectedContactId={session.selected_contact_id}
                onSelectContact={handleSelectContact}
                respondingContactId={session.responding_contact_id}
                maxRangeKm={scenario.definition_json.max_range_km || 100}
              />
            </div>

            {/* Contact Legend */}
            <div className="mt-4 w-full max-w-md grid grid-cols-3 gap-4 text-center">
              {["friendly", "hostile", "unknown"].map(type => (
                <div key={type} className="bg-gray-800 rounded-lg p-3 border border-gray-700">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <span className={`w-3 h-3 rounded-full border-2 flex items-center justify-center text-[8px] font-bold ${
                      type === "friendly" ? "bg-blue-500 border-blue-500" :
                      type === "hostile" ? "bg-red-500 border-red-500" :
                      "bg-amber-500 border-amber-500"
                    }`}>
                      {type === "friendly" ? "F" : type === "hostile" ? "H" : "?"}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400 capitalize">{type}</span>
                  <span className="text-xs text-gray-500 block mt-0.5">
                    {session.contacts.filter(c => c.classification === type).length}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Details & Response */}
          <div className="lg:col-span-5 space-y-6">
            {/* Standing Orders */}
            <StandingOrdersBanner
              orders={session.standing_orders}
              activePhase={session.current_phase}
            />

            {/* Contact Detail */}
            <ContactDetail
              contact={selectedContact}
              phase={session.current_phase}
            />

            {/* Response Buttons */}
            {selectedContact && !session.session_completed && (
              <ResponseButtons
                onAllow={() => handleResponse("allow")}
                onChallenge={() => handleResponse("challenge")}
                onAlarm={() => handleResponse("alarm")}
                disabled={responding || session.session_completed}
                responding={responding}
                correctResponse={showResult ? correctResponse : null}
                showResult={showResult}
              />
            )}

            {/* Session Complete */}
            {session.session_completed && (
              <div className="bg-green-500/20 border border-green-500/50 rounded-lg p-6 text-center">
                <svg className="w-12 h-12 text-green-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="text-xl font-bold text-green-400 mb-2">Session Complete</h3>
                <p className="text-gray-300 mb-4">Time expired. All contacts processed.</p>
                <button
                  onClick={handleCompleteSession}
                  className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700"
                >
                  View Results
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default WatchGame;