
interface StandingOrder {
  id: string;
  name: string;
  trigger: string;
  action: string;
  priority: number;
  is_active: boolean;
}

interface StandingOrdersBannerProps {
  orders: StandingOrder[];
  activePhase: string;
}

export function StandingOrdersBanner({ orders, activePhase }: StandingOrdersBannerProps) {
  const activeOrders = orders.filter(o => o.is_active);

  if (activeOrders.length === 0) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
        <h3 className="font-semibold text-amber-900">Standing Orders — {activePhase.replace("_", " ")} Phase</h3>
      </div>
      <div className="space-y-2">
        {activeOrders
          .sort((a, b) => b.priority - a.priority)
          .map(order => (
            <div key={order.id} className="bg-white border border-amber-200 rounded p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <p className="font-medium text-amber-800">{order.name}</p>
                  <p className="text-xs text-amber-600 mt-0.5 font-mono">{order.trigger} → {order.action}</p>
                </div>
                <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-medium rounded">
                  Priority {order.priority}
                </span>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

export default StandingOrdersBanner;