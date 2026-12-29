import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Tag,
  ArrowRight,
  Crown,
} from 'lucide-react';
import { useCart } from '@/src/context/CartContext';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import { validateCoupon } from '@/src/services/api';
import SmartImage from '@/src/components/SmartImage';
import RecommendedSaladsStrip from '@/src/components/RecommendedSaladsStrip';

export default function CartPage() {
  const { items, subtotal, memberDiscount, updateQuantity, removeItem } = useCart();
  const { membership } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(null);

  const deliveryFee =
    membership?.status === 'active' && membership.plan.freeDelivery ? 0 : items.length > 0 ? 3.99 : 0;

  const couponDiscount = appliedCoupon ? appliedCoupon.discount : 0;
  const total = Math.max(0, Number((subtotal - memberDiscount - couponDiscount + deliveryFee).toFixed(2)));

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await validateCoupon(couponInput, subtotal);
      setAppliedCoupon({ code: res.coupon.code, discount: res.discountAmount });
      showToast(`Applied ${res.coupon.code}: -$${res.discountAmount.toFixed(2)}`);
    } catch (err: any) {
      showToast(err.message || 'Invalid coupon code.', 'error');
    }
  };

  return (
    <div className="min-h-screen leaf-pattern-bg py-10 sm:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1D3124] mb-8">
          Your FreshFit Cart
        </h1>

        {items.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#DFEAD9] p-12 text-center shadow-xs">
            <ShoppingBag className="w-10 h-10 text-[#4A7C59]/60 mx-auto mb-3" />
            <h2 className="font-display text-2xl font-semibold text-[#1D3124]">
              Your basket is empty
            </h2>
            <p className="mt-2 text-sm text-[#5B6F61]">
              Explore chef-crafted bowls or compose your own layered salad.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/menu"
                className="rounded-xl border border-[#DCE5D8] bg-white px-5 py-2.5 text-sm font-semibold text-[#1D3124]"
              >
                Browse Menu
              </Link>
              <Link
                to="/builder"
                className="rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Build Your Own Salad
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-[#DFEAD9] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center shadow-xs"
                >
                  <SmartImage
                    slug={item.imageSlug}
                    alt={item.name}
                    className="w-24 h-24 rounded-xl shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4A7C59]">
                          {item.itemType === 'custom' ? 'Custom Bowl' : 'Chef Signature'}
                        </span>
                        <h3 className="font-display text-lg font-semibold text-[#1D3124]">
                          {item.name}
                        </h3>
                      </div>
                      <span className="font-mono text-base font-semibold text-[#1D3124] tabular-nums">
                        ${(item.unitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>

                    {item.customSummary && (
                      <p className="mt-1 text-xs text-[#5B6F61] line-clamp-2">
                        {item.customSummary}
                      </p>
                    )}
                    {item.notes && (
                      <p className="mt-1 text-xs italic text-[#7A6A55]">Note: {item.notes}</p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <span className="font-mono text-xs text-[#607465] tabular-nums">
                        {item.calories} cal · {item.protein}g protein
                      </span>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center rounded-xl border border-[#DCE5D8] bg-[#FAFBF9]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 text-[#3F5647]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 font-mono text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-1.5 text-[#3F5647]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label="Remove item"
                          className="p-2 rounded-xl text-[#8C9B8F] hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-4 rounded-2xl bg-white border border-[#DFEAD9] p-6 shadow-xs space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#1D3124]">Order Summary</h2>

              {/* Coupon Input */}
              <div>
                <label className="block text-xs font-semibold text-[#4A5E50] mb-1.5">
                  Promo Code (try SPROUT10 or FRESH15)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#718577] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="SPROUT10"
                      className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] pl-8 pr-3 py-2 text-xs font-mono uppercase text-[#1D3124] focus:outline-none focus:border-[#4A7C59]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="rounded-xl bg-[#EEF5EA] px-3.5 py-2 text-xs font-semibold text-[#2E523A] hover:bg-[#DFECD9]"
                  >
                    Apply
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 text-sm border-t border-[#EDF3EA] pt-4">
                <div className="flex justify-between text-[#4D6153]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
                </div>

                {memberDiscount > 0 && membership && (
                  <div className="flex justify-between text-[#4A7C59] font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Crown className="w-3.5 h-3.5 text-[#C67D4E]" />
                      {membership.plan.name} ({membership.plan.discountPercent}%)
                    </span>
                    <span className="font-mono tabular-nums">-${memberDiscount.toFixed(2)}</span>
                  </div>
                )}

                {appliedCoupon && (
                  <div className="flex justify-between text-[#4A7C59] font-medium">
                    <span>Promo ({appliedCoupon.code})</span>
                    <span className="font-mono tabular-nums">-${couponDiscount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-[#4D6153]">
                  <span>Chilled Delivery</span>
                  <span className="font-mono tabular-nums">
                    {deliveryFee === 0 ? 'Free' : `$${deliveryFee.toFixed(2)}`}
                  </span>
                </div>

                <div className="flex justify-between pt-3 border-t border-[#EDF3EA] text-base font-semibold text-[#1D3124]">
                  <span>Estimated Total</span>
                  <span className="font-mono tabular-nums">${total.toFixed(2)}</span>
                </div>
              </div>

              <p className="text-[11px] text-[#667B6B] bg-[#F6F9F4] rounded-xl p-2.5 text-center">
                Demo mode: no real payment is collected at checkout.
              </p>

              <button
                type="button"
                onClick={() =>
                  navigate('/checkout', {
                    state: { couponCode: appliedCoupon?.code, couponDiscount },
                  })
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] py-3.5 text-sm font-semibold text-white shadow-sm hover:opacity-95"
              >
                <span>Proceed to Demo Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="mt-10">
          <RecommendedSaladsStrip limit={4} />
        </div>
      </div>
    </div>
  );
}
