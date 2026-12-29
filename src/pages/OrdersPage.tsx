import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Package, XCircle } from 'lucide-react';
import { getOrders, cancelOrder } from '@/src/services/api';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useToast } from '@/src/context/ToastContext';
import type { Order } from '@/src/types';

const STATUS_STEPS = ['Placed', 'Preparing', 'Out for Delivery', 'Delivered'];

export default function OrdersPage() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    if (!user) return;
    setLoading(true);
    const list = await getOrders(user.id);
    setOrders(list);
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, [user?.id]);

  const handleReorder = (order: Order) => {
    order.items.forEach((i) => {
      addItem({
        itemType: i.itemType,
        saladId: i.saladId,
        customSaladId: i.customSaladId,
        name: i.name,
        imageSlug: i.imageSlug,
        pexelsQuery: i.pexelsQuery,
        unitPrice: i.unitPrice,
        calories: i.calories,
        protein: i.protein,
        carbs: i.carbs,
        fat: i.fat,
        quantity: i.quantity,
        notes: i.notes,
        customSummary: i.customSummary,
      });
    });
    showToast(`Added items from ${order.orderNumber} back to your cart.`);
  };

  const handleCancel = async (orderId: string) => {
    await cancelOrder(orderId);
    showToast('Order cancelled.', 'info');
    loadOrders();
  };

  return (
    <div className="min-h-screen leaf-pattern-bg py-10 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1D3124]">
              My Orders
            </h1>
            <p className="text-sm text-[#5B6F61] mt-1">
              Track fresh preparation milestones or reorder past favorites in one click.
            </p>
          </div>
          <Link
            to="/menu"
            className="rounded-xl bg-[#4A7C59] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Order Another Bowl
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-white border border-[#DFEAD9] animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#DFEAD9] p-12 text-center">
            <Package className="w-10 h-10 text-[#4A7C59]/60 mx-auto mb-3" />
            <h2 className="font-display text-2xl text-[#1D3124]">No orders yet</h2>
            <p className="mt-2 text-sm text-[#5B6F61]">
              When you place a bowl order, you can track freshness milestones right here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => {
              const stepIdx = STATUS_STEPS.indexOf(order.status);
              return (
                <div
                  key={order.id}
                  className="rounded-2xl bg-white border border-[#DFEAD9] p-6 shadow-xs space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF3EA] pb-4">
                    <div>
                      <span className="font-mono text-sm font-semibold text-[#1D3124]">
                        {order.orderNumber}
                      </span>
                      <span className="block text-xs text-[#607465]">
                        {new Date(order.createdAt).toLocaleDateString()} · {order.deliveryTimeSlot}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          order.status === 'Cancelled'
                            ? 'bg-red-50 text-red-700'
                            : order.status === 'Delivered'
                            ? 'bg-[#E9F2E5] text-[#2E523A]'
                            : 'bg-[#FDF1E4] text-[#9A582C]'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="font-mono text-lg font-semibold text-[#1D3124] tabular-nums">
                        ${order.totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* 4-Step Animated Status Bar */}
                  {order.status !== 'Cancelled' && (
                    <div className="grid grid-cols-4 gap-2">
                      {STATUS_STEPS.map((step, idx) => {
                        const reached = idx <= stepIdx;
                        return (
                          <div key={step} className="space-y-1.5">
                            <div
                              className={`h-2 rounded-full transition-colors ${
                                reached ? 'bg-[#4A7C59]' : 'bg-[#E9F0E6]'
                              }`}
                            />
                            <span
                              className={`block text-[11px] font-medium ${
                                reached ? 'text-[#1D3124]' : 'text-[#8FA093]'
                              }`}
                            >
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Line Items */}
                  <div className="space-y-2">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-sm text-[#354B3C]"
                      >
                        <span>
                          {item.quantity} × {item.name}
                        </span>
                        <span className="font-mono text-xs text-[#607465]">
                          ${(item.unitPrice * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-[#EDF3EA] flex flex-wrap items-center justify-end gap-3">
                    {order.status === 'Placed' && (
                      <button
                        type="button"
                        onClick={() => handleCancel(order.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel Order</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleReorder(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF5EA] px-4 py-2 text-xs font-semibold text-[#2E523A] hover:bg-[#E1ECE0]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reorder</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
