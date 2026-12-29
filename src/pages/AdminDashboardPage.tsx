import React, { useState, useEffect } from 'react';
import { ShieldCheck, Plus, Trash2 } from 'lucide-react';
import {
  getAllOrders,
  updateOrderStatus,
  getSalads,
  saveSalad,
  deleteSalad,
  getIngredients,
  saveIngredient,
  deleteIngredient,
  getMembershipPlans,
  updatePlan,
  getCoupons,
  saveCoupon,
  deleteCoupon,
} from '@/src/services/api';
import { useToast } from '@/src/context/ToastContext';
import type {
  Order,
  OrderStatus,
  Salad,
  Ingredient,
  MembershipPlan,
  Coupon,
} from '@/src/types';

type Tab = 'orders' | 'salads' | 'ingredients' | 'plans' | 'coupons';

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [salads, setSalads] = useState<Salad[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  // Quick Add Forms
  const [newSaladName, setNewSaladName] = useState('');
  const [newSaladPrice, setNewSaladPrice] = useState('14.50');
  const [newIngName, setNewIngName] = useState('');
  const [newIngCat, setNewIngCat] = useState<Ingredient['category']>('veggie');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponValue, setNewCouponValue] = useState('15');

  const refreshAll = async () => {
    const [o, s, ing, p, c] = await Promise.all([
      getAllOrders(),
      getSalads(),
      getIngredients(),
      getMembershipPlans(),
      getCoupons(),
    ]);
    setOrders(o);
    setSalads(s);
    setIngredients(ing);
    setPlans(p);
    setCoupons(c);
  };

  useEffect(() => {
    refreshAll();
  }, []);

  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const handleCreateSalad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSaladName.trim()) return;
    await saveSalad({
      name: newSaladName.trim(),
      price: Number(newSaladPrice) || 14.5,
    });
    setNewSaladName('');
    showToast('Added new salad to menu.');
    refreshAll();
  };

  const handleCreateIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIngName.trim()) return;
    await saveIngredient({
      name: newIngName.trim(),
      category: newIngCat,
    });
    setNewIngName('');
    showToast('Added new ingredient to builder.');
    refreshAll();
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim()) return;
    await saveCoupon({
      code: newCouponCode.trim(),
      discountValue: Number(newCouponValue) || 10,
      discountType: 'percent',
    });
    setNewCouponCode('');
    showToast('Coupon created.');
    refreshAll();
  };

  return (
    <div className="min-h-screen leaf-pattern-bg py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#EEF5EA] text-[#4A7C59] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#1D3124]">
                Admin Kitchen Studio
              </h1>
              <p className="text-xs text-[#607465]">
                Manage live orders, menu bowls, ingredients, plans, and promo coupons.
              </p>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Orders', val: `${orders.length}` },
            { label: 'Demo Revenue', val: `$${totalRevenue.toFixed(2)}` },
            { label: 'Menu Bowls', val: `${salads.length}` },
            { label: 'Builder Ingredients', val: `${ingredients.length}` },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-2xl bg-white border border-[#DFEAD9] p-5">
              <span className="text-xs font-semibold text-[#607465]">{kpi.label}</span>
              <p className="font-mono text-2xl font-semibold text-[#1D3124] mt-1 tabular-nums">
                {kpi.val}
              </p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {(['orders', 'salads', 'ingredients', 'plans', 'coupons'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                tab === t
                  ? 'bg-[#4A7C59] text-white'
                  : 'bg-white border border-[#DFEAD9] text-[#4B5E51]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Orders Tab */}
        {tab === 'orders' && (
          <div className="rounded-2xl bg-white border border-[#DFEAD9] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-[#F6F9F4] border-b border-[#E5EDE2] text-xs uppercase text-[#54685A]">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EA]">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3 px-4 font-mono font-semibold">{ord.orderNumber}</td>
                    <td className="py-3 px-4 text-xs text-[#4D6153]">
                      {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </td>
                    <td className="py-3 px-4 font-mono">${ord.totalAmount.toFixed(2)}</td>
                    <td className="py-3 px-4">
                      <select
                        value={ord.status}
                        onChange={async (e) => {
                          await updateOrderStatus(ord.id, e.target.value as OrderStatus);
                          showToast(`Updated ${ord.orderNumber} status.`);
                          refreshAll();
                        }}
                        className="rounded-lg border border-[#DCE5D8] bg-[#FAFBF9] px-2.5 py-1 text-xs"
                      >
                        {['Placed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'].map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Salads Tab */}
        {tab === 'salads' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateSalad}
              className="rounded-2xl bg-white border border-[#DFEAD9] p-4 flex flex-wrap gap-3 items-center"
            >
              <input
                type="text"
                value={newSaladName}
                onChange={(e) => setNewSaladName(e.target.value)}
                placeholder="New salad name..."
                className="flex-1 min-w-[200px] rounded-xl border border-[#DCE5D8] px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.05"
                value={newSaladPrice}
                onChange={(e) => setNewSaladPrice(e.target.value)}
                className="w-28 rounded-xl border border-[#DCE5D8] px-3 py-2 text-sm font-mono"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Add Salad
              </button>
            </form>

            <div className="rounded-2xl bg-white border border-[#DFEAD9] divide-y divide-[#EDF3EA]">
              {salads.map((s) => (
                <div key={s.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-sm text-[#1D3124]">{s.name}</span>
                    <span className="block text-xs text-[#607465] font-mono">
                      ${s.price.toFixed(2)} · {s.calories} cal · {s.dietTags.join(', ')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSalad(s.id);
                      refreshAll();
                    }}
                    className="p-2 text-[#8D9D91] hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ingredients Tab */}
        {tab === 'ingredients' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateIngredient}
              className="rounded-2xl bg-white border border-[#DFEAD9] p-4 flex flex-wrap gap-3 items-center"
            >
              <input
                type="text"
                value={newIngName}
                onChange={(e) => setNewIngName(e.target.value)}
                placeholder="New ingredient name..."
                className="flex-1 min-w-[200px] rounded-xl border border-[#DCE5D8] px-3 py-2 text-sm"
              />
              <select
                value={newIngCat}
                onChange={(e) => setNewIngCat(e.target.value as Ingredient['category'])}
                className="rounded-xl border border-[#DCE5D8] px-3 py-2 text-sm"
              >
                <option value="base">Base</option>
                <option value="protein">Protein</option>
                <option value="veggie">Veggie</option>
                <option value="topping">Topping</option>
                <option value="dressing">Dressing</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Add Ingredient
              </button>
            </form>

            <div className="rounded-2xl bg-white border border-[#DFEAD9] divide-y divide-[#EDF3EA]">
              {ingredients.map((ing) => (
                <div key={ing.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-sm text-[#1D3124]">{ing.name}</span>
                    <span className="block text-xs text-[#607465] capitalize">
                      {ing.category} · ${ing.price.toFixed(2)} · {ing.calories} cal
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteIngredient(ing.id);
                      refreshAll();
                    }}
                    className="p-2 text-[#8D9D91] hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Plans Tab */}
        {tab === 'plans' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((p) => (
              <div key={p.id} className="rounded-2xl bg-white border border-[#DFEAD9] p-5 space-y-3">
                <h3 className="font-display text-xl font-semibold text-[#1D3124]">{p.name}</h3>
                <div className="text-xs text-[#607465]">
                  Monthly price:
                  <input
                    type="number"
                    step="0.01"
                    defaultValue={p.monthlyPrice}
                    onBlur={async (e) => {
                      await updatePlan({ ...p, monthlyPrice: Number(e.target.value) });
                      showToast(`Updated ${p.name} monthly pricing.`);
                      refreshAll();
                    }}
                    className="ml-2 w-24 rounded-lg border border-[#DCE5D8] px-2 py-1 font-mono"
                  />
                </div>
                <div className="text-xs text-[#607465]">
                  Discount %:
                  <input
                    type="number"
                    defaultValue={p.discountPercent}
                    onBlur={async (e) => {
                      await updatePlan({ ...p, discountPercent: Number(e.target.value) });
                      showToast(`Updated ${p.name} discount.`);
                      refreshAll();
                    }}
                    className="ml-2 w-20 rounded-lg border border-[#DCE5D8] px-2 py-1 font-mono"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Coupons Tab */}
        {tab === 'coupons' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateCoupon}
              className="rounded-2xl bg-white border border-[#DFEAD9] p-4 flex flex-wrap gap-3 items-center"
            >
              <input
                type="text"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value)}
                placeholder="Code (e.g. AUTUMN20)"
                className="flex-1 min-w-[180px] rounded-xl border border-[#DCE5D8] px-3 py-2 text-sm font-mono uppercase"
              />
              <input
                type="number"
                value={newCouponValue}
                onChange={(e) => setNewCouponValue(e.target.value)}
                className="w-24 rounded-xl border border-[#DCE5D8] px-3 py-2 text-sm font-mono"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Add Coupon (% off)
              </button>
            </form>

            <div className="rounded-2xl bg-white border border-[#DFEAD9] divide-y divide-[#EDF3EA]">
              {coupons.map((c) => (
                <div key={c.id} className="p-4 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-semibold text-sm text-[#1D3124]">{c.code}</span>
                    <span className="block text-xs text-[#607465]">{c.description}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCoupon(c.id);
                      refreshAll();
                    }}
                    className="p-2 text-[#8D9D91] hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
