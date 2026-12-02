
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

interface MonitorProps {
  contacts: Contact[];
  selectedContactId: string | null;
  onSelectContact: (contactId: string | null) => void;
  respondingContactId: string | null;
  maxRangeKm: number;
}

export function Monitor({ contacts, selectedContactId, onSelectContact, respondingContactId, maxRangeKm = 100 }: MonitorProps) {
  const rangeRings = [0.25, 0.5, 0.75, 1.0].map(frac => frac * maxRangeKm);

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-700 relative overflow-hidden" style={{ aspectRatio: "1/1", maxWidth: "440px", maxHeight: "440px" }}>
      <div className="absolute inset-0 animate-radar-sweep" style={{ background: "conic-gradient(from 0deg, transparent 0deg, rgba(0,255,100,0.1) 90deg, transparent 180deg)" }} />

      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 440 440">
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#00ff64" />
          </marker>
        </defs>
        <circle cx="220" cy="220" r="3" fill="#00ff64" />

        {rangeRings.map((ring, i) => (
          <circle
            key={i}
            cx="220"
            cy="220"
            r={(ring / maxRangeKm) * 200}
            fill="none"
            stroke="#00ff64"
            strokeWidth="0.5"
            strokeDasharray="4,4"
            opacity={0.5}
          />
        ))}

        {[0, 45, 90, 135, 180, 225, 270, 315].map(angle => {
          const rad = (angle - 90) * Math.PI / 180;
          const x = 220 + 200 * Math.cos(rad);
          const y = 220 + 200 * Math.sin(rad);
          return (
            <line
              key={angle}
              x1="220"
              y1="220"
              x2={x}
              y2={y}
              stroke="#00ff64"
              strokeWidth="0.5"
              strokeDasharray="8,8"
              opacity={0.3}
            />
          );
        })}

        {[0, 90, 180, 270].map(angle => {
          const rad = (angle - 90) * Math.PI / 180;
          const x = 220 + 215 * Math.cos(rad);
          const y = 220 + 215 * Math.sin(rad);
          return (
            <text
              key={angle}
              x={x}
              y={y}
              fill="#00ff64"
              fontSize="10"
              fontFamily="monospace"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {angle.toString().padStart(3, "0")}
            </text>
          );
        })}

        {rangeRings.map((ring, i) => (
          <text
            key={`range-${i}`}
            x="225"
            y={220 - (ring / maxRangeKm) * 200}
            fill="#00ff64"
            fontSize="9"
            fontFamily="monospace"
            opacity={0.7}
          >
            {ring.toFixed(0)}km
          </text>
        ))}
      </svg>

      {contacts.map(contact => (
        <ContactBlip
          key={contact.id}
          contact={contact}
          onClick={() => onSelectContact(contact.id)}
          isSelected={selectedContactId === contact.id}
          isResponding={respondingContactId === contact.id}
        />
      ))}

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-center text-xs text-green-400 font-mono">
        <div>YOU</div>
        <div className="text-[10px] opacity-70">{maxRangeKm} km range</div>
      </div>
    </div>
  );
}

// ContactBlip import inline to avoid circular dependency
interface ContactBlipProps {
  contact: Contact;
  onClick: () => void;
  isSelected: boolean;
  isResponding?: boolean;
  timeSinceSpawn?: number;
}

function ContactBlip({ contact, onClick, isSelected, isResponding, timeSinceSpawn = 0 }: ContactBlipProps) {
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

export default Monitor;