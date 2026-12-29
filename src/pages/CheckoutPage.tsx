import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { MapPin, Clock, Info, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useToast } from '@/src/context/ToastContext';
import { placeOrder } from '@/src/services/api';

const TIME_SLOTS = [
  'As soon as possible (30–40 min)',
  '12:00 PM – 1:00 PM',
  '1:00 PM – 2:00 PM',
  '6:00 PM – 7:00 PM',
];

export default function CheckoutPage() {
  const { user, membership } = useAuth();
  const { items, subtotal, memberDiscount, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as { couponCode?: string; couponDiscount?: number } | null) || {};

  const savedAddr = user?.savedAddresses?.[0];
  const [street, setStreet] = useState(savedAddr?.street || '');
  const [city, setCity] = useState(savedAddr?.city || '');
  const [addrState, setAddrState] = useState(savedAddr?.state || '');
  const [zipCode, setZipCode] = useState(savedAddr?.zipCode || '');
  const [instructions, setInstructions] = useState(savedAddr?.instructions || '');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    const addr = user?.savedAddresses?.[0];
    setStreet(addr?.street || '');
    setCity(addr?.city || '');
    setAddrState(addr?.state || '');
    setZipCode(addr?.zipCode || '');
    setInstructions(addr?.instructions || '');
  }, [user?.id, user?.savedAddresses]);

  const couponDiscount = state.couponDiscount || 0;
  const deliveryFee =
    membership?.status === 'active' && membership.plan.freeDelivery ? 0 : 3.99;
  const totalAmount = Math.max(
    0,
    Number((subtotal - memberDiscount - couponDiscount + deliveryFee).toFixed(2))
  );

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#1D3124]">Nothing to check out</h1>
        <Link
          to="/menu"
          className="mt-5 inline-block rounded-xl bg-[#4A7C59] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Browse Fresh Salads
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPlacing(true);
    try {
      const order = await placeOrder({
        userId: user.id,
        items,
        subtotal,
        memberDiscount,
        couponCode: state.couponCode,
        couponDiscount,
        deliveryFee,
        totalAmount,
        deliveryAddress: {
          id: savedAddr?.id || `addr_${Date.now()}`,
          label: 'Delivery',
          street,
          city,
          state: addrState,
          zipCode,
          instructions,
        },
        deliveryTimeSlot: timeSlot,
      });
      clearCart();
      showToast(`Order ${order.orderNumber} placed!`);
      navigate('/orders');
    } catch (err: any) {
      showToast(err.message || 'Unable to place order.', 'error');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="min-h-screen leaf-pattern-bg py-10 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4A7C59] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Cart</span>
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1D3124]">
            Demo Order Checkout
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF5EA] border border-[#CFE0C8] px-3.5 py-1.5 text-xs font-semibold text-[#3B6647]">
            <Info className="w-3.5 h-3.5" />
            Demo mode: no real payment
          </span>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            {/* Delivery Address */}
            <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#1D3124]">
                <MapPin className="w-4 h-4 text-[#4A7C59]" />
                <h2 className="font-display text-xl font-semibold">Delivery Address</h2>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A5E50] mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1D3124]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A5E50] mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1D3124]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A5E50] mb-1">State</label>
                  <input
                    type="text"
                    required
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1D3124]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A5E50] mb-1">ZIP</label>
                  <input
                    type="text"
                    required
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1D3124]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A5E50] mb-1">
                  Drop-off Instructions (optional)
                </label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Leave with concierge or ring bell"
                  className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1D3124]"
                />
              </div>
            </div>

            {/* Delivery Time Slot */}
            <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#1D3124]">
                <Clock className="w-4 h-4 text-[#4A7C59]" />
                <h2 className="font-display text-xl font-semibold">Chilled Delivery Window</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-all ${
                      timeSlot === slot
                        ? 'bg-[#EEF5EA] border-[#4A7C59] text-[#1D3124]'
                        : 'bg-[#FAFBF9] border-[#DCE5D8] text-[#54685A]'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Summary */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-[#DFEAD9] p-6 h-fit space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1D3124]">Bowls Summary</h2>

            <div className="divide-y divide-[#EDF3EA] max-h-60 overflow-y-auto">
              {items.map((i) => (
                <div key={i.id} className="py-2.5 flex justify-between gap-2 text-sm">
                  <div>
                    <span className="font-medium text-[#1D3124]">
                      {i.quantity} × {i.name}
                    </span>
                    {i.customSummary && (
                      <p className="text-[11px] text-[#667B6B] line-clamp-1">{i.customSummary}</p>
                    )}
                  </div>
                  <span className="font-mono text-[#1D3124] tabular-nums">
                    ${(i.unitPrice * i.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#EDF3EA] pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#4D6153]">
                <span>Subtotal</span>
                <span className="font-mono">${subtotal.toFixed(2)}</span>
              </div>
              {memberDiscount > 0 && (
                <div className="flex justify-between text-[#4A7C59]">
                  <span>Member Savings</span>
                  <span className="font-mono">-${memberDiscount.toFixed(2)}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#4A7C59]">
                  <span>Promo ({state.couponCode})</span>
                  <span className="font-mono">-${couponDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4D6153]">
                <span>Delivery</span>
                <span className="font-mono">
                  {deliveryFee === 0 ? 'Free' : `$${deliveryFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#EDF3EA] text-base font-semibold text-[#1D3124]">
                <span>Demo Order Total</span>
                <span className="font-mono">${totalAmount.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={placing}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] py-3.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{placing ? 'Placing Order...' : 'Place Demo Order'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
