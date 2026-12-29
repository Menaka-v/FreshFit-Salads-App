import { Info, X, Sparkles } from 'lucide-react';
import type { MembershipPlan } from '@/src/types';

interface MembershipDemoModalProps {
  plan: MembershipPlan | null;
  billingCycle: 'monthly' | 'yearly';
  confirming: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function MembershipDemoModal({
  plan,
  billingCycle,
  confirming,
  onClose,
  onConfirm,
}: MembershipDemoModalProps) {
  if (!plan) return null;

  const amount = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;

  return (
    <div className="fixed inset-0 z-50 bg-[#1D3124]/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl bg-[#FBF9F4] border border-[#DCE6D8] p-7 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF5EA] px-3 py-1 text-[11px] font-semibold text-[#3B6647]">
              <Info className="w-3.5 h-3.5" />
              Demo mode: no real payment
            </span>
            <h3 className="font-display text-2xl font-semibold text-[#1D3124] mt-3">
              Join {plan.name} Plan
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#607465] hover:bg-[#ECF2EA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl bg-white border border-[#E2EBDF] p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[#5C7062]">Selected Tier</span>
            <span className="font-semibold text-[#1D3124]">{plan.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C7062]">Billing Cycle</span>
            <span className="capitalize font-medium text-[#1D3124]">{billingCycle}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-[#EDF3EA]">
            <span className="text-[#5C7062]">Demo Amount</span>
            <span className="font-mono font-semibold text-[#4A7C59]">
              ${amount.toFixed(2)} (Demo)
            </span>
          </div>
        </div>

        <p className="mt-4 text-xs text-[#607465] leading-relaxed">
          No credit card required. Confirming activates {plan.discountPercent}% instant discounts and{' '}
          {plan.freeSaladsPerMonth} free custom salad credits in your account.
        </p>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-[#DCE5D8] bg-white py-2.5 text-sm font-semibold text-[#3F5647]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={confirming}
            onClick={onConfirm}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{confirming ? 'Activating...' : 'Activate Plan'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
