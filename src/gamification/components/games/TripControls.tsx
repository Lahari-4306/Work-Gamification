
interface TripControlsProps {
  currentTrip: number;
  maxTrips: number;
  timeRemainingMs: number;
  onSubmitTrip: () => void;
  onNextTrip: () => void;
  canSubmit: boolean;
  isSubmitting: boolean;
  tripCompleted: boolean;
}

export function TripControls({ currentTrip, maxTrips, timeRemainingMs, onSubmitTrip, onNextTrip, canSubmit, isSubmitting, tripCompleted }: TripControlsProps) {
  const formatTime = (ms: number) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const isLowTime = timeRemainingMs < 60000; // Less than 1 minute
  const isCriticalTime = timeRemainingMs < 10000; // Less than 10 seconds

  return (
    <div className="bg-white rounded-lg border shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Trip Controls</h3>
        <div className={`flex items-center gap-2 ${isCriticalTime ? "animate-pulse" : ""}`}>
          <svg className={`w-5 h-5 ${isCriticalTime ? "text-red-500" : isLowTime ? "text-amber-500" : "text-gray-400"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className={`font-mono font-semibold text-lg ${isCriticalTime ? "text-red-600" : isLowTime ? "text-amber-600" : "text-gray-900"}`}>
            {formatTime(timeRemainingMs)}
          </span>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-gray-600">Progress</span>
          <span className="font-medium text-gray-900">Trip {currentTrip} of {maxTrips}</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${((currentTrip - 1) / maxTrips) * 100}%` }}
          />
        </div>
      </div>

      {tripCompleted ? (
        <div className="space-y-3">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
            <svg className="w-8 h-8 text-green-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="font-medium text-green-800">Trip {currentTrip} Completed!</p>
            <p className="text-sm text-green-600 mt-1">Requirements met. Ready for next trip.</p>
          </div>
          {currentTrip < maxTrips && (
            <button
              onClick={onNextTrip}
              disabled={isSubmitting}
              className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
              Start Trip {currentTrip + 1}
            </button>
          )}
          {currentTrip >= maxTrips && (
            <button
              onClick={onSubmitTrip}
              disabled={isSubmitting}
              className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Complete Session
            </button>
          )}
        </div>
      ) : (
        <button
          onClick={onSubmitTrip}
          disabled={!canSubmit || isSubmitting}
          className={`w-full py-3 rounded-lg font-semibold flex items-center justify-center gap-2 ${
            canSubmit
              ? "bg-indigo-600 text-white hover:bg-indigo-700"
              : "bg-gray-200 text-gray-500 cursor-not-allowed"
          } disabled:opacity-50`}
        >
          {isSubmitting ? (
            <>
              <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Submitting...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Submit Trip
            </>
          )}
        </button>
      )}

      {!tripCompleted && !canSubmit && (
        <p className="text-center text-sm text-red-600 mt-3">
          Complete all requirements to submit this trip.
        </p>
      )}

      {timeRemainingMs <= 0 && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-center text-red-700 text-sm font-medium">
          Time expired! Trip will be auto-submitted.
        </div>
      )}
    </div>
  );
}

export default TripControls;