
interface ResponseButtonsProps {
  onAllow: () => void;
  onChallenge: () => void;
  onAlarm: () => void;
  disabled?: boolean;
  responding?: boolean;
  correctResponse?: string | null;
  showResult?: boolean;
}

export function ResponseButtons({ onAllow, onChallenge, onAlarm, disabled, responding, correctResponse, showResult }: ResponseButtonsProps) {
  const isDisabled = disabled || responding;

  const getButtonStyle = (action: "allow" | "challenge" | "alarm") => {
    if (!showResult || correctResponse === null) {
      switch (action) {
        case "allow": return "bg-green-600 hover:bg-green-700 text-white border-green-600";
        case "challenge": return "bg-amber-600 hover:bg-amber-700 text-white border-amber-600";
        case "alarm": return "bg-red-600 hover:bg-red-700 text-white border-red-600";
      }
    }

    const isCorrect = correctResponse === action;
    if (isCorrect) {
      switch (action) {
        case "allow": return "bg-green-600 text-white border-green-600 ring-2 ring-green-400";
        case "challenge": return "bg-amber-600 text-white border-amber-600 ring-2 ring-amber-400";
        case "alarm": return "bg-red-600 text-white border-red-600 ring-2 ring-red-400";
      }
    } else {
      return "bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed";
    }
  };

  const getIcon = (action: "allow" | "challenge" | "alarm") => {
    switch (action) {
      case "allow":
        return <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>;
      case "challenge":
        return <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
      case "alarm":
        return <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>;
    }
  };

  return (
    <div className="bg-white rounded-lg border p-5">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Response</h3>

      {showResult && correctResponse && (
        <div className="mb-4 p-3 rounded-lg bg-green-50 border border-green-200">
          <p className="text-sm font-medium text-green-800">
            Correct response: {correctResponse.charAt(0).toUpperCase() + correctResponse.slice(1)}
          </p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <button
          onClick={onAllow}
          disabled={isDisabled}
          className={`flex flex-col items-center gap-2 px-4 py-4 rounded-lg border-2 font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${getButtonStyle("allow")}`}
        >
          {getIcon("allow")}
          <span className="text-sm">ALLOW</span>
          <span className="text-xs font-normal opacity-80">Friendly / Known</span>
        </button>

        <button
          onClick={onChallenge}
          disabled={isDisabled}
          className={`flex flex-col items-center gap-2 px-4 py-4 rounded-lg border-2 font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${getButtonStyle("challenge")}`}
        >
          {getIcon("challenge")}
          <span className="text-sm">CHALLENGE</span>
          <span className="text-xs font-normal opacity-80">Unknown / Verify</span>
        </button>

        <button
          onClick={onAlarm}
          disabled={isDisabled}
          className={`flex flex-col items-center gap-2 px-4 py-4 rounded-lg border-2 font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${getButtonStyle("alarm")}`}
        >
          {getIcon("alarm")}
          <span className="text-sm">ALARM</span>
          <span className="text-xs font-normal opacity-80">Hostile / Threat</span>
        </button>
      </div>

      {responding && (
        <div className="mt-4 text-center">
          <div className="flex items-center justify-center gap-2 text-indigo-600">
            <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span className="text-sm font-medium">Processing response...</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default ResponseButtons;