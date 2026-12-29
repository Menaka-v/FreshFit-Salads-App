import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Crown, PauseCircle, PlayCircle, XCircle, Calendar, Sparkles } from 'lucide-react';
import {
  getMembershipPlans,
  subscribeMembership,
  updateMembershipStatus,
} from '@/src/services/api';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import type { MembershipPlan } from '@/src/types';

export default function MemberDashboardPage() {
  const { user, membership, refreshSession } = useAuth();
  const { showToast } = useToast();
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getMembershipPlans().then(setPlans);
  }, []);

  if (!user) return null;

  const handleSwitchPlan = async (plan: MembershipPlan) => {
    setBusy(true);
    try {
      await subscribeMembership(
        user.id,
        plan.id,
        membership?.billingCycle || 'monthly'
      );
      await refreshSession();
      showToast(`Switched membership to ${plan.name} (Demo mode).`);
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (status: 'active' | 'paused' | 'cancelled') => {
    setBusy(true);
    try {
      await updateMembershipStatus(user.id, status);
      await refreshSession();
      showToast(`Membership status updated to ${status}.`, 'info');
    } finally {
      setBusy(false);
    }
  };

  if (!membership) {
    return (
      <div className="min-h-[75vh] leaf-pattern-bg py-16 px-4">
        <div className="max-w-2xl mx-auto rounded-2xl bg-white border border-[#DFEAD9] p-10 text-center shadow-xs">
          <Crown className="w-10 h-10 text-[#C67D4E] mx-auto mb-3" />
          <h1 className="font-display text-3xl font-semibold text-[#1D3124]">
            No Active Membership Yet
          </h1>
          <p className="mt-2 text-sm text-[#5B6F61]">
            Explore Sprout, Garden, or Forest plans to unlock automatic bowl discounts and free
            custom salad credits in demo mode.
          </p>
          <Link
            to="/pricing"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] px-6 py-3 text-sm font-semibold text-white"
          >
            <Sparkles className="w-4 h-4" />
            <span>Compare Membership Plans</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen leaf-pattern-bg py-10 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A7C59]">
              Demo mode: no real payment
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1D3124] mt-1">
              Member Dashboard
            </h1>
          </div>
          <span
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
              membership.status === 'active'
                ? 'bg-[#E9F2E5] text-[#2E523A]'
                : membership.status === 'paused'
                ? 'bg-[#FDF1E4] text-[#9A582C]'
                : 'bg-red-50 text-red-700'
            }`}
          >
            Status: {membership.status}
          </span>
        </div>

        {/* Metrics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-gradient-to-br from-[#F1F7EE] to-white border border-[#CFE0C8] p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4A7C59]">
              <Crown className="w-4 h-4 text-[#C67D4E]" />
              <span>Current Tier</span>
            </div>
            <p className="font-display text-3xl font-semibold text-[#1D3124] mt-2">
              {membership.plan.name}
            </p>
            <p className="text-xs text-[#5B6F61] mt-1">
              {membership.plan.discountPercent}% off every order ·{' '}
              <span className="capitalize">{membership.billingCycle}</span>
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6F61]">
              Free Custom Salad Credits
            </span>
            <p className="font-mono text-3xl font-semibold text-[#1D3124] mt-2 tabular-nums">
              {membership.freeSaladsRemaining}
              <span className="text-sm font-normal text-[#647869]">
                {' '}
                / {membership.plan.freeSaladsPerMonth} remaining
              </span>
            </p>
            <p className="text-xs text-[#5B6F61] mt-1">Resets automatically each cycle</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5B6F61]">
              <Calendar className="w-4 h-4 text-[#4A7C59]" />
              <span>Next Renewal Date</span>
            </div>
            <p className="font-mono text-2xl font-semibold text-[#1D3124] mt-2">
              {new Date(membership.renewalDate).toLocaleDateString()}
            </p>
            <p className="text-xs text-[#4A7C59] mt-1">
              Total demo savings: ${membership.totalSaved.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Upgrade / Downgrade Switcher */}
        <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6">
          <h2 className="font-display text-xl font-semibold text-[#1D3124] mb-4">
            Upgrade or Switch Tier
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((p) => {
              const isCurrent = p.id === membership.planId && membership.status === 'active';
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between ${
                    isCurrent ? 'border-[#4A7C59] bg-[#F5F9F3]' : 'border-[#E2EBDF]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-semibold text-[#1D3124]">
                        {p.name}
                      </h3>
                      <span className="font-mono text-sm font-semibold text-[#4A7C59]">
                        ${p.monthlyPrice.toFixed(2)}/mo
                      </span>
                    </div>
                    <p className="text-xs text-[#607465] mt-1">
                      {p.discountPercent}% discount · {p.freeSaladsPerMonth} free bowls/mo
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || busy}
                    onClick={() => handleSwitchPlan(p)}
                    className={`mt-4 w-full rounded-xl py-2 text-xs font-semibold ${
                      isCurrent
                        ? 'bg-[#E5EFE1] text-[#3B6647]'
                        : 'bg-[#1D3124] text-white hover:bg-[#2E4C39]'
                    }`}
                  >
                    {isCurrent ? 'Active Tier' : `Switch to ${p.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pause / Resume / Cancel Controls */}
        <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1D3124]">
              Manage Subscription Status
            </h2>
            <p className="text-xs text-[#607465]">
              Pause anytime while traveling or resume immediately in demo mode.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {membership.status === 'active' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatusChange('paused')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECCFB1] bg-[#FDF5EC] px-4 py-2 text-xs font-semibold text-[#8A4D26]"
              >
                <PauseCircle className="w-4 h-4" />
                <span>Pause Plan</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatusChange('active')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] px-4 py-2 text-xs font-semibold text-white"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Resume Plan</span>
              </button>
            )}
            {membership.status !== 'cancelled' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatusChange('cancelled')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                <XCircle className="w-4 h-4" />
                <span>Cancel Membership</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
