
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

interface ContactBlipProps {
  contact: Contact;
  onClick: () => void;
  isSelected: boolean;
  isResponding?: boolean;
  timeSinceSpawn?: number;
}

export function ContactBlip({ contact, onClick, isSelected, isResponding, timeSinceSpawn = 0 }: ContactBlipProps) {
  const getClassificationColor = (classification: string) => {
    switch (classification) {
      case "friendly": return "bg-blue-500 border-blue-500";
      case "hostile": return "bg-red-500 border-red-500";
      case "unknown": return "bg-amber-500 border-amber-500";
      default: return "bg-gray-500 border-gray-500";
    }
  };

  const getClassificationLabel = (classification: string) => {
    switch (classification) {
      case "friendly": return "F";
      case "hostile": return "H";
      case "unknown": return "?";
      default: return "?";
    }
  };

  const angle = (contact.bearing - 90) * (Math.PI / 180);
  const radius = 200;
  const normalizedRange = Math.min(contact.range_km / 100, 1);
  const distance = radius * normalizedRange;
  const x = distance * Math.cos(angle) + 220;
  const y = distance * Math.sin(angle) + 220;

  return (
    <div
      className="absolute transition-all duration-300 cursor-pointer"
      style={{
        left: `${x}px`,
        top: `${y}px`,
        transform: "translate(-50%, -50%)",
        zIndex: isSelected ? 10 : 5,
      }}
      onClick={onClick}
    >
      <div
        className={`w-3 h-3 rounded-full border-2 flex items-center justify-center ${getClassificationColor(contact.classification)} ${isSelected ? "ring-2 ring-indigo-500" : ""} ${isResponding ? "animate-pulse" : ""}`}
        style={{ boxShadow: "0 0 8px rgba(0,0,0,0.3)" }}
      >
        <span className="text-[8px] font-bold text-white">{getClassificationLabel(contact.classification)}</span>
      </div>

      {isSelected && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-56 bg-gray-900 text-white rounded-lg p-3 text-xs shadow-lg z-20 whitespace-nowrap">
          <div className="font-mono font-semibold mb-1">{contact.call_sign}</div>
          <div className="grid grid-cols-2 gap-1 text-xs opacity-90">
            <span>Bearing:</span> <span>{contact.bearing}°</span>
            <span>Range:</span> <span>{contact.range_km.toFixed(1)} km</span>
            <span>Alt:</span> <span>{contact.altitude_ft.toLocaleString()} ft</span>
            <span>Speed:</span> <span>{contact.speed_kts} kts</span>
            <span>Heading:</span> <span>{contact.heading}°</span>
            <span>Class:</span> <span className="capitalize">{contact.classification}</span>
          </div>
          {contact.is_emergency && (
            <div className="mt-2 text-red-300 text-center font-medium animate-pulse">⚠ EMERGENCY</div>
          )}
        </div>
      )}

      {timeSinceSpawn < 10000 && (
        <div className="absolute -top-2 -right-2 w-2 h-2 bg-green-500 rounded-full animate-pulse" />
      )}
    </div>
  );
}

export default ContactBlip;