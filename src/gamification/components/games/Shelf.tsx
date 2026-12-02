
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

interface ShelfProps {
  products: Product[];
  onInspect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  cartQuantities: Record<string, number>;
  requirements: Requirement[];
}

interface Requirement {
  id: string;
  name: string;
  category: string;
  min_quantity: number;
  max_price_per_unit?: number;
  quality_threshold?: number;
}

export function Shelf({ products, onInspect, onAddToCart, cartQuantities, requirements }: ShelfProps) {
  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      produce: "bg-green-100 text-green-800 border-green-200",
      dairy: "bg-blue-100 text-blue-800 border-blue-200",
      meat: "bg-red-100 text-red-800 border-red-200",
      pantry: "bg-amber-100 text-amber-800 border-amber-200",
      frozen: "bg-purple-100 text-purple-800 border-purple-200",
      bakery: "bg-orange-100 text-orange-800 border-orange-200",
    };
    return colors[category] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  const getRequirementForProduct = (product: Product) => {
    return requirements.find(r => r.category === product.category);
  };

  const isRequirementMet = (product: Product) => {
    const req = getRequirementForProduct(product);
    if (!req) return false;
    const qty = cartQuantities[product.id] || 0;
    if (qty < req.min_quantity) return false;
    if (req.max_price_per_unit && product.current_price > req.max_price_per_unit) return false;
    if (req.quality_threshold && product.quality_score < req.quality_threshold) return false;
    return true;
  };

  const groupedProducts = products.reduce((acc, product) => {
    if (!acc[product.category]) acc[product.category] = [];
    acc[product.category].push(product);
    return acc;
  }, {} as Record<string, Product[]>);

  return (
    <div className="space-y-6">
      {Object.entries(groupedProducts).map(([category, catProducts]) => (
        <div key={category} className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {catProducts.map((product) => {
              const req = getRequirementForProduct(product);
              const qty = cartQuantities[product.id] || 0;
              const isMet = isRequirementMet(product);
              const isInCart = qty > 0;

              return (
                <div
                  key={product.id}
                  className={`relative bg-white rounded-lg border p-3 transition-all hover:shadow-md ${
                    isMet ? "border-green-300 bg-green-50" : "border-gray-200"
                  }`}
                >
                  {isMet && (
                    <div className="absolute -top-2 -right-2 w-5 h-5 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      ✓
                    </div>
                  )}
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-gray-900 truncate">{product.name}</h4>
                        <span className={`px-1.5 py-0.5 text-xs rounded-full border ${getCategoryColor(product.category)}`}>
                          {product.category}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 space-y-0.5">
                        <span className="font-semibold text-gray-900">${product.current_price.toFixed(2)} / {product.unit}</span>
                        <span>Quality: {product.quality_score}/100</span>
                        <span>Freshness: {product.freshness_days} days</span>
                        {req && (
                          <>
                            <span className={qty >= req.min_quantity ? "text-green-600" : "text-red-600"}>
                              Qty: {qty}/{req.min_quantity}
                            </span>
                            {req.max_price_per_unit && (
                              <span className={product.current_price <= req.max_price_per_unit ? "text-green-600" : "text-red-600"}>
                                Max $: {product.current_price <= req.max_price_per_unit ? "✓" : `$${req.max_price_per_unit.toFixed(2)}`}
                              </span>
                            )}
                            {req.quality_threshold && (
                              <span className={product.quality_score >= req.quality_threshold ? "text-green-600" : "text-red-600"}>
                                Min Quality: {product.quality_score >= req.quality_threshold ? "✓" : req.quality_threshold}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                    <button
                      onClick={() => onInspect(product)}
                      className="flex-1 text-sm text-indigo-600 hover:text-indigo-700 font-medium py-1.5"
                    >
                      Inspect
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onAddToCart(product)}
                        disabled={isInCart && qty >= (req?.min_quantity || 10)}
                        className="p-1.5 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Add to cart"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                      </button>
                      {isInCart && (
                        <span className="text-sm font-medium text-gray-900 w-8 text-center">{qty}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export default Shelf;