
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

interface InspectionModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  cartQuantity: number;
  requirement: Requirement | null;
}

export function InspectionModal({ product, isOpen, onClose, onAddToCart, cartQuantity, requirement }: InspectionModalProps) {
  if (!isOpen || !product) return null;

  const getRequirementMet = () => {
    if (!requirement) return null;
    const qtyMet = cartQuantity >= requirement.min_quantity;
    const priceMet = requirement.max_price_per_unit ? product.current_price <= requirement.max_price_per_unit : true;
    const qualityMet = requirement.quality_threshold ? product.quality_score >= requirement.quality_threshold : true;
    return { qtyMet, priceMet, qualityMet };
  };

  const status = getRequirementMet();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-2xl w-full max-w-md mx-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Product Details</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-4 flex-1 overflow-y-auto">
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="bg-gray-100 rounded-lg p-4 w-20 h-20 flex items-center justify-center">
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2 12h16m-16-2v4h16v-4m-16 0l-2 2m-2-2l-2 2m-2-2l2 2m2-2l2-2" />
                </svg>
              </div>
              <div className="flex-1">
                <h4 className="text-xl font-bold text-gray-900">{product.name}</h4>
                <span className="text-sm text-gray-500">{product.category}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium">Unit Price</p>
                <p className="text-lg font-semibold text-gray-900">${product.current_price.toFixed(2)} / {product.unit}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium">Base Price</p>
                <p className="text-lg font-semibold text-gray-900">${product.base_price.toFixed(2)} / {product.unit}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium">Quality Score</p>
                <p className={`text-lg font-semibold ${product.quality_score >= 80 ? "text-green-600" : product.quality_score >= 60 ? "text-amber-600" : "text-red-600"}`}>
                  {product.quality_score} / 100
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-medium">Freshness</p>
                <p className="text-lg font-semibold text-gray-900">{product.freshness_days} days</p>
              </div>
            </div>

            {requirement && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h5 className="text-sm font-semibold text-blue-900 mb-2">Requirement</h5>
                <div className="space-y-2">
                  <div className={`flex items-center gap-2 ${status?.qtyMet ? "text-green-700" : "text-red-700"}`}>
                    <span className="font-medium">{cartQuantity}/{requirement.min_quantity}</span>
                    <span className="text-xs">units required</span>
                    {status?.qtyMet ? <span className="text-green-500">✓ Met</span> : <span className="text-red-500">✗ Not met</span>}
                  </div>
                  {requirement.max_price_per_unit !== undefined && (
                    <div className={`flex items-center gap-2 ${status?.priceMet ? "text-green-700" : "text-red-700"}`}>
                      <span className="font-medium">${product.current_price.toFixed(2)}</span>
                      <span className="text-xs">max: ${requirement.max_price_per_unit.toFixed(2)}</span>
                      {status?.priceMet ? <span className="text-green-500">✓ Met</span> : <span className="text-red-500">✗ Too expensive</span>}
                    </div>
                  )}
                  {requirement.quality_threshold !== undefined && (
                    <div className={`flex items-center gap-2 ${status?.qualityMet ? "text-green-700" : "text-red-700"}`}>
                      <span className="font-medium">{product.quality_score}</span>
                      <span className="text-xs">min quality: {requirement.quality_threshold}</span>
                      {status?.qualityMet ? <span className="text-green-500">✓ Met</span> : <span className="text-red-500">✗ Too low</span>}
                    </div>
                  )}
                </div>
              </div>
            )}

            {product.metadata && Object.entries(product.metadata).length > 0 && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h5 className="text-sm font-semibold text-gray-900 mb-2">Additional Info</h5>
                <div className="space-y-1 text-sm text-gray-600">
                  {Object.entries(product.metadata).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <span className="text-gray-500 capitalize">{key.replace(/_/g, " ")}:</span>
                      <span className="font-medium">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="p-4 border-t bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-gray-700">Quantity:</label>
              <div className="flex items-center border rounded-lg overflow-hidden">
                <button
                  onClick={() => onAddToCart(product, Math.max(0, cartQuantity - 1))}
                  disabled={cartQuantity <= 0}
                  className="px-3 py-1 bg-white border-r text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  −
                </button>
                <span className="px-3 py-1 font-medium text-gray-900 border-x">{cartQuantity}</span>
                <button
                  onClick={() => onAddToCart(product, cartQuantity + 1)}
                  className="px-3 py-1 bg-white text-gray-700 hover:bg-gray-50"
                >
                  +
                </button>
              </div>
            </div>
            <button
              onClick={() => onAddToCart(product, requirement ? requirement.min_quantity : 1)}
              disabled={cartQuantity <= 0}
              className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InspectionModal;