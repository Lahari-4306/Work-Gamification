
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

interface ContactDetailProps {
  contact: Contact | null;
  phase: "approach" | "identification" | "engagement" | "post_engagement";
}

export function ContactDetail({ contact, phase }: ContactDetailProps) {
  if (!contact) {
    return (
      <div className="bg-white rounded-lg border p-5 h-full flex flex-col justify-center items-center text-gray-500">
        <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <p className="text-center">Select a contact on the monitor to view details</p>
      </div>
    );
  }

  const getClassificationColor = (classification: string) => {
    switch (classification) {
      case "friendly": return "bg-blue-100 text-blue-800 border-blue-200";
      case "hostile": return "bg-red-100 text-red-800 border-red-200";
      case "unknown": return "bg-amber-100 text-amber-800 border-amber-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getPhaseGuidance = () => {
    switch (phase) {
      case "approach":
        return "Monitor contact approach. Prepare for identification.";
      case "identification":
        return "Identify contact using available sensors. Determine classification.";
      case "engagement":
        return "Engagement authorized. Respond to threats immediately.";
      case "post_engagement":
        return "Assess engagement results. Continue monitoring.";
      default:
        return "";
    }
  };

  return (
    <div className="bg-white rounded-lg border p-5 h-full flex flex-col">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900 font-mono">{contact.call_sign}</h3>
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border mt-1 ${getClassificationColor(contact.classification)}`}>
            {contact.classification.toUpperCase()}
          </span>
        </div>
        {contact.is_emergency && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-3 py-1 rounded-lg animate-pulse">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span className="font-medium">EMERGENCY</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4 bg-gray-50 rounded-lg p-3">
        <div>
          <p className="text-xs text-gray-500 uppercase font-medium">Bearing</p>
          <p className="text-lg font-bold font-mono text-gray-900">{contact.bearing}°</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase font-medium">Range</p>
          <p className="text-lg font-bold font-mono text-gray-900">{contact.range_km.toFixed(1)} km</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase font-medium">Altitude</p>
          <p className="text-lg font-bold font-mono text-gray-900">{contact.altitude_ft.toLocaleString()} ft</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase font-medium">Speed</p>
          <p className="text-lg font-bold font-mono text-gray-900">{contact.speed_kts} kts</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase font-medium">Heading</p>
          <p className="text-lg font-bold font-mono text-gray-900">{contact.heading}°</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase font-medium">Closure</p>
          <p className="text-lg font-bold font-mono text-gray-900">
            {contact.speed_kts > 0 ? "Inbound" : "Stationary"}
          </p>
        </div>
      </div>

      <div className="mb-4 p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
        <p className="text-xs text-indigo-700 font-medium uppercase tracking-wide mb-1">Current Phase: {phase.replace("_", " ")}</p>
        <p className="text-sm text-indigo-800">{getPhaseGuidance()}</p>
      </div>

      {contact.metadata && Object.entries(contact.metadata).length > 0 && (
        <div className="mt-auto border-t pt-4">
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Additional Data</h4>
          <div className="space-y-1 text-sm text-gray-600">
            {Object.entries(contact.metadata).map(([key, value]) => (
              <div key={key} className="flex justify-between">
                <span className="text-gray-500 capitalize">{key.replace(/_/g, " ")}:</span>
                <span className="font-medium font-mono text-gray-900">{String(value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ContactDetail;