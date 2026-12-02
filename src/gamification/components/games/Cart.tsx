
interface CartItem {
  product: {
    id: string;
    name: string;
    category: string;
    current_price: number;
    unit: string;
    quality_score: number;
    freshness_days: number;
  };
  quantity: number;
}

interface Requirement {
  id: string;
  name: string;
  category: string;
  min_quantity: number;
  max_price_per_unit?: number;
  quality_threshold?: number;
}

interface CartProps {
  items: CartItem[];
  requirements: Requirement[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
  tripNumber: number;
  maxTrips: number;
  timeRemainingMs: number;
}

export function Cart({ items, requirements, onUpdateQuantity, onRemove, tripNumber, maxTrips, timeRemainingMs }: CartProps) {
  const formatTime = (ms: number) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      produce: "bg-green-100 text-green-800",
      dairy: "bg-blue-100 text-blue-800",
      meat: "bg-red-100 text-red-800",
      pantry: "bg-amber-100 text-amber-800",
      frozen: "bg-purple-100 text-purple-800",
      bakery: "bg-orange-100 text-orange-800",
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };

  const getRequirement = (category: string) => {
    return requirements.find(r => r.category === category);
  };

  const isRequirementMet = (item: CartItem) => {
    const req = getRequirement(item.product.category);
    if (!req) return { qty: true, price: true, quality: true };
    return {
      qty: item.quantity >= req.min_quantity,
      price: req.max_price_per_unit ? item.product.current_price <= req.max_price_per_unit : true,
      quality: req.quality_threshold ? item.product.quality_score >= req.quality_threshold : true,
    };
  };

  const totalCost = items.reduce((sum, item) => sum + item.product.current_price * item.quantity, 0);

  return (
    <div className="bg-white rounded-lg border shadow-sm flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Shopping Cart</h3>
        <div className="flex items-center gap-4 text-sm">
          <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full font-medium">
            Trip {tripNumber} of {maxTrips}
          </span>
          <span className={`font-mono font-semibold ${timeRemainingMs < 60000 ? "text-red-600" : "text-gray-900"}`}>
            {formatTime(timeRemainingMs)}
          </span>
        </div>
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {items.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <p>Cart is empty</p>
            <p className="text-xs">Add products from the shelf</p>
          </div>
        ) : (
          items.map((item) => {
            const req = getRequirement(item.product.category);
            const status = isRequirementMet(item);
            const allMet = status.qty && status.price && status.quality;
            const itemTotal = item.product.current_price * item.quantity;

            return (
              <div
                key={item.product.id}
                className={`border rounded-lg p-3 ${allMet ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200"}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-gray-900 truncate">{item.product.name}</h4>
                      <span className={`px-1.5 py-0.5 text-xs rounded-full border ${getCategoryColor(item.product.category)}`}>
                        {item.product.category}
                      </span>
                      {allMet && <span className="text-green-600 text-xs font-medium">✓ Complete</span>}
                    </div>
                    <div className="text-sm text-gray-600 space-y-0.5">
                      <span>${item.product.current_price.toFixed(2)} / {item.product.unit}</span>
                      {req && (
                        <>
                          <span className={status.qty ? "text-green-600" : "text-red-600"}>
                            Qty: {item.quantity}/{req.min_quantity} {status.qty ? "✓" : "✗"}
                          </span>
                          {req.max_price_per_unit && (
                            <span className={status.price ? "text-green-600" : "text-red-600"}>
                              Price: ${item.product.current_price.toFixed(2)} ≤ ${req.max_price_per_unit.toFixed(2)} {status.price ? "✓" : "✗"}
                            </span>
                          )}
                          {req.quality_threshold && (
                            <span className={status.quality ? "text-green-600" : "text-red-600"}>
                              Quality: {item.product.quality_score} ≥ {req.quality_threshold} {status.quality ? "✓" : "✗"}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center border rounded-lg overflow-hidden">
                      <button
                        onClick={() => onUpdateQuantity(item.product.id, Math.max(0, item.quantity - 1))}
                        disabled={item.quantity <= 0}
                        className="px-2 py-1 bg-white border-r text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        −
                      </button>
                      <span className="px-3 py-1 font-medium text-gray-900 border-x min-w-[3rem] text-center">{item.quantity}</span>
                      <button
                        onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                        className="px-2 py-1 bg-white text-gray-700 hover:bg-gray-50"
                      >
                        +
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">${itemTotal.toFixed(2)}</p>
                      <button
                        onClick={() => onRemove(item.product.id)}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t bg-gray-50">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-600">Total</span>
          <span className="text-xl font-bold text-gray-900">${totalCost.toFixed(2)}</span>
        </div>
        <div className="flex gap-3">
          {items.length > 0 && (
            <button
              className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200"
              disabled
            >
              Submit Trip
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default Cart;