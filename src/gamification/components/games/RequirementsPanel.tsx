
interface Requirement {
  id: string;
  name: string;
  category: string;
  min_quantity: number;
  max_price_per_unit?: number;
  quality_threshold?: number;
}

interface CartItem {
  product: {
    id: string;
    category: string;
    current_price: number;
    quality_score: number;
  };
  quantity: number;
}

interface RequirementsPanelProps {
  requirements: Requirement[];
  cartItems: CartItem[];
}

function priceFormat(value: number): string {
  return value.toFixed(2);
}

export function RequirementsPanel({ requirements, cartItems }: RequirementsPanelProps) {
  const categoryQuantities: Record<string, number> = {};
  cartItems.forEach((item) => {
    categoryQuantities[item.product.category] = (categoryQuantities[item.product.category] || 0) + item.quantity;
  });

  const getItemPrice = (category: string) => {
    const item = cartItems.find(i => i.product.category === category);
    return item ? item.product.current_price : 0;
  };

  const getItemQuality = (category: string) => {
    const item = cartItems.find(i => i.product.category === category);
    return item ? item.product.quality_score : 0;
  };

  const getRequirementStatus = (req: Requirement) => {
    const qty = categoryQuantities[req.category] || 0;
    const price = getItemPrice(req.category);
    const quality = getItemQuality(req.category);

    const qtyMet = qty >= req.min_quantity;
    const priceMet = req.max_price_per_unit ? price <= req.max_price_per_unit : true;
    const qualityMet = req.quality_threshold ? quality >= req.quality_threshold : true;

    const allMet = qtyMet && priceMet && qualityMet;

    return { qty, qtyMet, priceMet, qualityMet, allMet, price, quality };
  };

  const allRequirementsMet = requirements.every(req => getRequirementStatus(req).allMet);

  return (
    <div className="bg-white rounded-lg border shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Trip Requirements</h3>
        <span className={`px-3 py-1 rounded-full font-medium text-sm ${
          allRequirementsMet ? "bg-green-100 text-green-800 border border-green-300" : "bg-amber-100 text-amber-800 border border-amber-300"
        }`}>
          {allRequirementsMet ? "All Met" : "Incomplete"}
        </span>
      </div>

      <div className="space-y-3">
        {requirements.map((req) => {
          const status = getRequirementStatus(req);
          return (
            <div key={req.id} className={`p-3 rounded-lg border ${status.allMet ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200"}`}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-semibold text-gray-900">{req.name}</h4>
                  <p className="text-xs text-gray-500 capitalize">{req.category} category</p>
                </div>
                <span className={`text-xs font-medium ${status.allMet ? "text-green-600" : "text-red-600"}`}>
                  {status.allMet ? "✓ Met" : "✗ Not met"}
                </span>
              </div>
              <div className="space-y-1 text-sm">
                <div className={`flex justify-between ${status.qtyMet ? "text-green-600" : "text-red-600"}`}>
                  <span className="font-medium">{status.qty}</span>
                  <span className="text-xs">{req.min_quantity} units</span>
                </div>
                {req.max_price_per_unit !== undefined && (
                  <div className={`flex justify-between ${status.priceMet ? "text-green-600" : "text-red-600"}`}>
                    <span className="font-medium">${priceFormat(status.price)}</span>
                    <span className="text-xs">max: ${priceFormat(req.max_price_per_unit)}</span>
                  </div>
                )}
                {req.quality_threshold !== undefined && (
                  <div className={`flex justify-between ${status.qualityMet ? "text-green-600" : "text-red-600"}`}>
                    <span className="font-medium">{status.quality}</span>
                    <span className="text-xs">min quality: {req.quality_threshold}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {requirements.length === 0 && (
          <div className="text-center py-6 text-gray-500 text-sm">
            No requirements defined for this trip.
          </div>
        )}
      </div>
    </div>
  );
}

export default RequirementsPanel;