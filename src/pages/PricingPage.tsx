import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Crown, SlidersHorizontal } from 'lucide-react';
import { getMembershipPlans, subscribeMembership } from '@/src/services/api';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import MembershipCard, { estimateMonthlyValue } from '@/src/components/MembershipCard';
import MembershipDemoModal from '@/src/components/MembershipDemoModal';
import type { MembershipPlan } from '@/src/types';

export default function PricingPage() {
  const { user, membership, refreshSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [bowlsPerWeek, setBowlsPerWeek] = useState(3);
  const [selectedTierSlug, setSelectedTierSlug] = useState<'sprout' | 'garden' | 'forest'>('garden');
  const [modalPlan, setModalPlan] = useState<MembershipPlan | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    getMembershipPlans().then(setPlans);
  }, []);

  const bestSlug = useMemo(() => {
    if (plans.length === 0) return 'garden';
    return [...plans].sort(
      (a, b) =>
        estimateMonthlyValue(b, bowlsPerWeek, billingCycle).netSavings -
        estimateMonthlyValue(a, bowlsPerWeek, billingCycle).netSavings
    )[0].slug;
  }, [plans, bowlsPerWeek, billingCycle]);

  const handleOpenDemoJoin = (plan: MembershipPlan) => {
    if (!user) {
      showToast('Please sign in first to join a FreshFit membership.', 'info');
      navigate('/login', { state: { from: '/pricing' } });
      return;
    }
    setModalPlan(plan);
  };

  const handleConfirmDemoMembership = async () => {
    if (!user || !modalPlan) return;
    setConfirming(true);
    try {
      await subscribeMembership(user.id, modalPlan.id, billingCycle);
      await refreshSession();
      showToast(`Welcome to ${modalPlan.name} Membership (Demo mode).`);
      setModalPlan(null);
      navigate('/member-dashboard');
    } catch (err: any) {
      showToast(err.message || 'Could not update membership.', 'error');
    } finally {
      setConfirming(false);
    }
  };

  const colBg = (slug: 'sprout' | 'garden' | 'forest') =>
    selectedTierSlug === slug ? 'bg-[#EEF5EA]/70' : '';

  return (
    <div className="min-h-screen leaf-pattern-bg py-12 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF5EA] border border-[#CFE0C8] px-3.5 py-1 text-xs font-semibold text-[#3B6647] mb-3">
            <Crown className="w-3.5 h-3.5 text-[#C67D4E]" />
            <span>Demo mode: no real payment</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1D3124]">
            FreshFit Membership Plans
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#54685A]">
            Click any card to compare perks, adjust your weekly bowl cadence to preview real-time
            savings, or expand any feature inside a card.
          </p>

          {/* Controls: Monthly / Yearly + Bowls/Week Estimator */}
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="inline-flex items-center rounded-2xl bg-white border border-[#DCE5D8] p-1.5 shadow-xs">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`rounded-xl px-5 py-2 text-sm font-semibold transition-all ${
                  billingCycle === 'monthly'
                    ? 'bg-[#4A7C59] text-white shadow-xs'
                    : 'text-[#4B5E51] hover:text-[#1D3124]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`rounded-xl px-5 py-2 text-sm font-semibold transition-all inline-flex items-center gap-2 ${
                  billingCycle === 'yearly'
                    ? 'bg-[#4A7C59] text-white shadow-xs'
                    : 'text-[#4B5E51] hover:text-[#1D3124]'
                }`}
              >
                <span>Yearly</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    billingCycle === 'yearly'
                      ? 'bg-white/20 text-white'
                      : 'bg-[#FDF1E4] text-[#B66A43]'
                  }`}
                >
                  2 Months Free
                </span>
              </button>
            </div>

            <div className="inline-flex items-center gap-3 rounded-2xl bg-white border border-[#DCE5D8] px-4 py-2.5 shadow-xs min-w-[260px]">
              <SlidersHorizontal className="w-4 h-4 text-[#4A7C59] shrink-0" />
              <div className="flex-1 text-left">
                <div className="flex justify-between text-[11px] font-semibold text-[#4A5E50]">
                  <span>Your weekly bowls</span>
                  <span className="font-mono text-[#1D3124]">{bowlsPerWeek} / week</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={7}
                  step={1}
                  value={bowlsPerWeek}
                  onChange={(e) => setBowlsPerWeek(Number(e.target.value))}
                  aria-label="Estimated bowls per week"
                  className="w-full accent-[#4A7C59] cursor-pointer mt-1"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Membership Cards */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => {
            const isCurrent = Boolean(
              membership &&
                membership.status === 'active' &&
                membership.plan.slug === plan.slug
            );
            return (
              <MembershipCard
                key={plan.id}
                plan={plan}
                billingCycle={billingCycle}
                bowlsPerWeek={bowlsPerWeek}
                isSelected={selectedTierSlug === plan.slug}
                isCurrent={isCurrent}
                isBestForCadence={bestSlug === plan.slug}
                onSelect={() => setSelectedTierSlug(plan.slug)}
                onJoin={() => handleOpenDemoJoin(plan)}
              />
            );
          })}
        </div>

        {/* Interactive Plan Comparison Table (highlights selected card column) */}
        <div className="mt-14 rounded-2xl bg-white border border-[#DFEAD9] overflow-hidden shadow-xs">
          <div className="px-6 py-5 border-b border-[#E7EFE4] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#1D3124]">
              Plan Comparison
            </h2>
            <span className="text-xs text-[#5E7264]">
              Highlighting <strong className="capitalize text-[#4A7C59]">{selectedTierSlug}</strong> tier
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-[#F6F9F4] border-b border-[#E7EFE4] text-xs uppercase tracking-wider text-[#54685A]">
                  <th className="py-3.5 px-6">Benefit</th>
                  <th
                    onClick={() => setSelectedTierSlug('sprout')}
                    className={`py-3.5 px-6 cursor-pointer transition-colors ${colBg('sprout')}`}
                  >
                    Sprout
                  </th>
                  <th
                    onClick={() => setSelectedTierSlug('garden')}
                    className={`py-3.5 px-6 cursor-pointer transition-colors ${colBg('garden')}`}
                  >
                    Garden
                  </th>
                  <th
                    onClick={() => setSelectedTierSlug('forest')}
                    className={`py-3.5 px-6 cursor-pointer transition-colors ${colBg('forest')}`}
                  >
                    Forest
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EB]">
                <tr>
                  <td className="py-3.5 px-6 font-medium text-[#1D3124]">Order Discount</td>
                  <td className={`py-3.5 px-6 font-mono transition-colors ${colBg('sprout')}`}>5%</td>
                  <td className={`py-3.5 px-6 font-mono font-semibold text-[#4A7C59] transition-colors ${colBg('garden')}`}>12%</td>
                  <td className={`py-3.5 px-6 font-mono font-semibold text-[#4A7C59] transition-colors ${colBg('forest')}`}>20%</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 font-medium text-[#1D3124]">Free Custom Salads / Mo</td>
                  <td className={`py-3.5 px-6 transition-colors ${colBg('sprout')}`}>0</td>
                  <td className={`py-3.5 px-6 font-mono transition-colors ${colBg('garden')}`}>2 bowls</td>
                  <td className={`py-3.5 px-6 font-mono transition-colors ${colBg('forest')}`}>8 bowls</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 font-medium text-[#1D3124]">Delivery Perks</td>
                  <td className={`py-3.5 px-6 text-[#647869] transition-colors ${colBg('sprout')}`}>Standard ($3.99)</td>
                  <td className={`py-3.5 px-6 text-[#3B6647] font-medium transition-colors ${colBg('garden')}`}>Free Delivery</td>
                  <td className={`py-3.5 px-6 text-[#3B6647] font-medium transition-colors ${colBg('forest')}`}>Free Priority Delivery</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 font-medium text-[#1D3124]">Weekly Nutrition Report</td>
                  <td className={`py-3.5 px-6 text-[#90A294] transition-colors ${colBg('sprout')}`}>—</td>
                  <td className={`py-3.5 px-6 transition-colors ${colBg('garden')}`}>
                    <Check className="w-4 h-4 text-[#4A7C59]" />
                  </td>
                  <td className={`py-3.5 px-6 transition-colors ${colBg('forest')}`}>
                    <Check className="w-4 h-4 text-[#4A7C59]" />
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 font-medium text-[#1D3124]">Personalized Meal Plan</td>
                  <td className={`py-3.5 px-6 text-[#90A294] transition-colors ${colBg('sprout')}`}>—</td>
                  <td className={`py-3.5 px-6 text-[#90A294] transition-colors ${colBg('garden')}`}>—</td>
                  <td className={`py-3.5 px-6 transition-colors ${colBg('forest')}`}>
                    <Check className="w-4 h-4 text-[#4A7C59]" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <MembershipDemoModal
        plan={modalPlan}
        billingCycle={billingCycle}
        confirming={confirming}
        onClose={() => setModalPlan(null)}
        onConfirm={handleConfirmDemoMembership}
      />
    </div>
  );
}
