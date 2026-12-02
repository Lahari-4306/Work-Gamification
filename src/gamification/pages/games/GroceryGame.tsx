import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { startSession, ingestEvents, completeSession, getScenarioDefinition, getMyAssignments } from "../../../services/api";
import { initEventQueue, enqueueEvents } from "../../services/gameApi";
import { Shelf } from "../../components/games/Shelf";
import { Cart } from "../../components/games/Cart";
import { RequirementsPanel } from "../../components/games/RequirementsPanel";
import { TripControls } from "../../components/games/TripControls";
import { InspectionModal } from "../../components/games/InspectionModal";

interface Product {
  id: string;
  name: string;
  category: string;
  base_price: number;
  current_price: number;
  unit: string;
  quality_score: number;
  freshness_days: number;
  metadata?: Record<string, unknown>;
}

interface Requirement {
  id: string;
  name: string;
  category: string;
  min_quantity: number;
  max_price_per_unit?: number;
  quality_threshold?: number;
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
    trips: number;
    trip_duration_minutes: number;
    products: Product[];
    requirements: Requirement[];
  } & Record<string, unknown>;
  scoring_rules_json: Record<string, unknown>;
}

interface SessionState {
  trip: number;
  max_trips: number;
  products: Product[];
  requirements: Requirement[];
  cart: Record<string, number>;
  trip_start_time: number;
  time_remaining_ms: number;
  trip_completed: boolean;
  all_completed: boolean;
}

export function GroceryGame() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<ScenarioDefinition | null>(null);
  const [session, setSession] = useState<SessionState | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showInspection, setShowInspection] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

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
          trip: 1,
          max_trips: def.trips || 3,
          products: def.products || [],
          requirements: def.requirements || [],
          cart: {},
          trip_start_time: Date.now(),
          time_remaining_ms: (def.trip_duration_minutes || 12) * 60 * 1000,
          trip_completed: false,
          all_completed: false,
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

  // Timer for trip time remaining
  useEffect(() => {
    if (!session) return;

    const interval = setInterval(() => {
      setSession(prev => {
        if (!prev) return prev;
        const remaining = Math.max(0, prev.time_remaining_ms - 1000);
        if (remaining <= 0 && !prev.trip_completed) {
          // Auto-submit trip when time expires
          handleSubmitTrip();
        }
        return { ...prev, time_remaining_ms: remaining };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [session]);

  // Send events to server
  const sendEvents = useCallback(async (events: GameEvent[]) => {
    if (!sessionId) return;
    try {
      await ingestEvents(sessionId, { events });
    } catch (err) {
      console.error("Failed to send events:", err);
      // Events are queued locally for retry
      enqueueEvents(sessionId, events);
    }
  }, [sessionId]);

  // Track product inspection
  const handleInspect = useCallback((product: Product) => {
    setSelectedProduct(product);
    setShowInspection(true);

    // Send inspection event
    if (session && sessionId) {
      const event: GameEvent = {
        event_id: crypto.randomUUID(),
        event_type: "product_inspected",
        event_schema_version: "1.0.0",
        utc_timestamp: new Date().toISOString(),
        elapsed_ms: elapsedMs,
        state_json: { trip: session.trip, cart: session.cart },
        info_available_json: { product_id: product.id },
        payload_json: { product_id: product.id },
      };
      sendEvents([event]);
    }
  }, [session, sessionId, elapsedMs, sendEvents]);

  // Add to cart
  const handleAddToCart = useCallback((product: Product, quantity?: number) => {
    if (!session) return;

    const newQty = quantity !== undefined ? quantity : (session.cart[product.id] || 0) + 1;
    const newCart = { ...session.cart, [product.id]: Math.max(0, newQty) };

    setSession(prev => prev ? { ...prev, cart: newCart } : null);

    // Send event
    if (sessionId) {
      const event: GameEvent = {
        event_id: crypto.randomUUID(),
        event_type: "cart_updated",
        event_schema_version: "1.0.0",
        utc_timestamp: new Date().toISOString(),
        elapsed_ms: elapsedMs,
        state_json: { trip: session.trip, cart: newCart },
        info_available_json: { product_id: product.id },
        payload_json: { product_id: product.id, quantity: newQty },
      };
      sendEvents([event]);
    }
  }, [session, sessionId, elapsedMs, sendEvents]);

  // Remove from cart
  const handleRemoveFromCart = useCallback((productId: string) => {
    if (!session) return;

    const newCart = { ...session.cart };
    delete newCart[productId];

    setSession(prev => prev ? { ...prev, cart: newCart } : null);

    if (sessionId) {
      const event: GameEvent = {
        event_id: crypto.randomUUID(),
        event_type: "cart_updated",
        event_schema_version: "1.0.0",
        utc_timestamp: new Date().toISOString(),
        elapsed_ms: elapsedMs,
        state_json: { trip: session.trip, cart: newCart },
        info_available_json: { product_id: productId },
        payload_json: { product_id: productId, quantity: 0 },
      };
      sendEvents([event]);
    }
  }, [session, sessionId, elapsedMs, sendEvents]);

  // Check if all requirements are met
  const checkRequirementsMet = useCallback(() => {
    if (!session || !scenario) return false;

    const categoryQuantities: Record<string, number> = {};
    session.cart && Object.entries(session.cart).forEach(([productId, qty]) => {
      const product = scenario.definition_json.products.find(p => p.id === productId);
      if (product) {
        categoryQuantities[product.category] = (categoryQuantities[product.category] || 0) + qty;
      }
    });

    return scenario.definition_json.requirements.every(req => {
      const qty = categoryQuantities[req.category] || 0;
      const product = scenario.definition_json.products.find(p => p.category === req.category);
      const priceMet = req.max_price_per_unit ? (product?.current_price || 0) <= req.max_price_per_unit : true;
      const qualityMet = req.quality_threshold ? (product?.quality_score || 0) >= req.quality_threshold : true;
      return qty >= req.min_quantity && priceMet && qualityMet;
    });
  }, [session, scenario]);

  // Submit trip
  const handleSubmitTrip = useCallback(async () => {
    if (!session || !sessionId || submitting) return;
    if (!checkRequirementsMet() && !session.trip_completed) return;

    setSubmitting(true);
    try {
      const events: GameEvent[] = [{
        event_id: crypto.randomUUID(),
        event_type: "trip_submitted",
        event_schema_version: "1.0.0",
        utc_timestamp: new Date().toISOString(),
        elapsed_ms: elapsedMs,
        state_json: { trip: session.trip, cart: session.cart },
        info_available_json: {},
        payload_json: { trip: session.trip, cart: session.cart },
      }];
      await sendEvents(events);

      if (session.trip >= session.max_trips) {
        // Complete session
        await completeSession(sessionId, { status: "completed" });
        setSession(prev => prev ? { ...prev, all_completed: true, trip_completed: true } : null);
      } else {
        // Next trip
        const def = scenario?.definition_json;
        setSession(prev => prev ? {
          ...prev,
          trip: prev.trip + 1,
          cart: {},
          trip_start_time: Date.now(),
          time_remaining_ms: (def?.trip_duration_minutes || 12) * 60 * 1000,
          trip_completed: true,
        } : null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit trip");
    } finally {
      setSubmitting(false);
    }
  }, [session, sessionId, scenario, elapsedMs, checkRequirementsMet, sendEvents, submitting]);

  // Next trip
  const handleNextTrip = useCallback(() => {
    if (!session || !scenario) return;
    const def = scenario.definition_json;
    setSession(prev => prev ? {
      ...prev,
      trip_completed: false,
      time_remaining_ms: (def.trip_duration_minutes || 12) * 60 * 1000,
      trip_start_time: Date.now(),
    } : null);
  }, [scenario]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow border max-w-md text-center">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Error</h2>
          <p className="text-gray-600">{error}</p>
          <button
            onClick={() => navigate("/gamification/dashboard")}
            className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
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

  const canSubmit = checkRequirementsMet() || session.trip_completed;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{scenario.name}</h1>
            <p className="text-gray-600">Trip {session.trip} of {session.max_trips} • Grocery Planning Game</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full font-medium text-sm">
              Trip {session.trip} / {session.max_trips}
            </span>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Shelf & Cart */}
          <div className="lg:col-span-8 space-y-6">
            {/* Shelf */}
            <div className="bg-white rounded-lg border shadow-sm p-5">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Store Shelf</h2>
              <Shelf
                products={session.products}
                onInspect={handleInspect}
                onAddToCart={handleAddToCart}
                cartQuantities={session.cart}
                requirements={session.requirements}
              />
            </div>

            {/* Cart */}
            <Cart
              items={Object.entries(session.cart).map(([productId, quantity]) => ({
                product: session.products.find(p => p.id === productId)!,
                quantity,
              })).filter(item => item.product)}
              requirements={session.requirements}
              onUpdateQuantity={(productId, qty) => handleAddToCart(
                session.products.find(p => p.id === productId)!,
                qty
              )}
              onRemove={handleRemoveFromCart}
              tripNumber={session.trip}
              maxTrips={session.max_trips}
              timeRemainingMs={session.time_remaining_ms}
            />
          </div>

          {/* Right: Requirements & Trip Controls */}
          <div className="lg:col-span-4 space-y-6">
            <RequirementsPanel
              requirements={session.requirements}
              cartItems={Object.entries(session.cart).map(([productId, quantity]) => ({
                product: session.products.find(p => p.id === productId)!,
                quantity,
              })).filter(item => item.product)}
            />
            <TripControls
              currentTrip={session.trip}
              maxTrips={session.max_trips}
              timeRemainingMs={session.time_remaining_ms}
              onSubmitTrip={handleSubmitTrip}
              onNextTrip={handleNextTrip}
              canSubmit={canSubmit}
              isSubmitting={submitting}
              tripCompleted={session.trip_completed}
            />
          </div>
        </div>
      </div>

      {/* Inspection Modal */}
      <InspectionModal
        product={selectedProduct}
        isOpen={showInspection}
        onClose={() => setShowInspection(false)}
        onAddToCart={handleAddToCart}
        cartQuantity={session.cart[selectedProduct?.id || ""] || 0}
        requirement={selectedProduct ? session.requirements.find(r => r.category === selectedProduct.category) || null : null}
      />
    </div>
  );
}

export default GroceryGame;