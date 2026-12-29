import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Sprout,
  Flower2,
  Trees,
  ChevronDown,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { MembershipPlan } from '@/src/types';

interface MembershipCardProps {
  plan: MembershipPlan;
  billingCycle: 'monthly' | 'yearly';
  bowlsPerWeek: number;
  isSelected: boolean;
  isCurrent: boolean;
  isBestForCadence: boolean;
  onSelect: () => void;
  onJoin: () => void;
}

const FEATURE_DETAILS: Record<string, string> = {
  '5%': 'Applied automatically at checkout across menu bowls and custom salads.',
  '12%': 'Applied automatically to every order — stacks with seasonal promo codes.',
  '20%': 'Maximum daily savings applied automatically to every bowl and add-on.',
  'delivery': 'Saves $3.99 chilled delivery fee on every single weekly bowl order.',
  'priority': 'Front-of-queue harvest wash and priority 30-minute chilled courier window.',
  'free': 'Redeemable toward any chef salad or Build Your Own Salad bowl each month.',
  'report': 'Weekly digest tracking calories, protein balance, and fiber intake.',
  'meal plan': 'Tailored 7-day salad rotation matched to your macro and allergy profile.',
  'Builder': 'Full access to save custom favorite bowls and quick-load them anytime.',
  'allergy': 'Highlights nuts, dairy, gluten, and other saved allergens automatically.',
};

function getFeatureHint(text: string): string {
  const lower = text.toLowerCase();
  for (const [key, hint] of Object.entries(FEATURE_DETAILS)) {
    if (lower.includes(key.toLowerCase())) return hint;
  }
  return 'Included automatically while your FreshFit membership is active.';
}

export function estimateMonthlyValue(plan: MembershipPlan, bowlsPerWeek: number, billingCycle: 'monthly' | 'yearly') {
  const avgBowl = 14.5;
  const monthlyOrders = bowlsPerWeek * 4.33;
  const orderDiscountSavings = monthlyOrders * avgBowl * (plan.discountPercent / 100);
  const freeBowlValue = plan.freeSaladsPerMonth * avgBowl;
  const deliverySavings = plan.freeDelivery ? monthlyOrders * 3.99 : 0;
  const effectiveMonthlyFee =
    billingCycle === 'yearly' ? plan.yearlyPrice / 12 : plan.monthlyPrice;

  const grossPerks = orderDiscountSavings + freeBowlValue + deliverySavings;
  const netSavings = grossPerks - effectiveMonthlyFee;

  return {
    grossPerks: Number(grossPerks.toFixed(2)),
    netSavings: Number(netSavings.toFixed(2)),
    effectiveMonthlyFee: Number(effectiveMonthlyFee.toFixed(2)),
  };
}

export default function MembershipCard({
  plan,
  billingCycle,
  bowlsPerWeek,
  isSelected,
  isCurrent,
  isBestForCadence,
  onSelect,
  onJoin,
}: MembershipCardProps) {
  const [expandedFeature, setExpandedFeature] = useState<string | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const displayPrice = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
  const { grossPerks, netSavings, effectiveMonthlyFee } = estimateMonthlyValue(
    plan,
    bowlsPerWeek,
    billingCycle
  );

  const TierIcon =
    plan.slug === 'sprout' ? Sprout : plan.slug === 'garden' ? Flower2 : Trees;

  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      whileHover={{ y: -5 }}
      transition={{ type: 'spring', stiffness: 280, damping: 22 }}
      className={`group relative rounded-2xl p-7 border flex flex-col text-left cursor-pointer select-none transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[#4A7C59] ${
        isSelected
          ? 'bg-gradient-to-b from-[#EDF6EA] via-[#F8FCF6] to-white border-[#4A7C59] ring-2 ring-[#4A7C59]/25 shadow-lg'
          : plan.isPopular
          ? 'bg-gradient-to-b from-[#F4F9F2] to-white border-[#95B88E] shadow-md hover:border-[#4A7C59]'
          : 'bg-white border-[#DFE8DC] shadow-xs hover:border-[#7CA982] hover:shadow-md'
      }`}
    >
      {/* Top Ribbons */}
      <div className="absolute -top-3.5 left-6 right-6 flex items-center justify-between gap-2 pointer-events-none">
        {isBestForCadence ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#1D3124] px-3 py-1 text-[11px] font-semibold text-white shadow-xs">
            <TrendingUp className="w-3 h-3 text-[#A3D47C]" />
            Best for {bowlsPerWeek}/wk
          </span>
        ) : (
          <span />
        )}

        {plan.isPopular && (
          <span className="rounded-full bg-gradient-to-r from-[#4A7C59] to-[#74A656] px-3.5 py-1 text-[11px] font-semibold text-white shadow-sm">
            Most Popular
          </span>
        )}
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#1D3124]">{plan.name}</h3>
          <p className="mt-1 text-xs text-[#5D7062]">{plan.tagline}</p>
        </div>

        <motion.span
          animate={{ scale: isSelected ? 1.08 : 1, rotate: isSelected ? 4 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 18 }}
          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
            isSelected
              ? 'bg-[#4A7C59] text-white shadow-xs'
              : 'bg-[#EEF5EA] text-[#4A7C59] group-hover:bg-[#E1EFE0]'
          }`}
        >
          <TierIcon className="w-5 h-5" />
        </motion.span>
      </div>

      {/* Price Display */}
      <div className="mt-5 pb-4 border-b border-[#E5EDE2]">
        <div className="flex items-baseline gap-1.5">
          <motion.span
            key={`${plan.id}-${billingCycle}`}
            initial={{ opacity: 0.4, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="font-mono text-4xl font-semibold text-[#1D3124] tabular-nums"
          >
            ${displayPrice.toFixed(2)}
          </motion.span>
          <span className="text-xs text-[#647869]">
            / {billingCycle === 'yearly' ? 'year' : 'month'}
          </span>
        </div>

        {billingCycle === 'yearly' ? (
          <p className="mt-1 text-xs font-medium text-[#4A7C59]">
            Equals ${effectiveMonthlyFee.toFixed(2)}/mo · Save ${(plan.monthlyPrice * 2).toFixed(2)}/yr
          </p>
        ) : (
          <p className="mt-1 text-xs text-[#6A7E70]">
            Or ${plan.yearlyPrice.toFixed(2)}/yr (2 months free)
          </p>
        )}

        {/* Interactive Value Estimator Pill */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            setShowBreakdown((prev) => !prev);
          }}
          className={`mt-3 rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
            netSavings > 0
              ? 'bg-[#E9F3E5] text-[#285136] border border-[#CFE2C8]'
              : 'bg-[#F5F7F3] text-[#4C6152] border border-[#E3ECE0]'
          }`}
        >
          <span className="font-medium">
            {netSavings > 0
              ? `Est. net gain: +$${netSavings.toFixed(2)}/mo`
              : `Est. perks value: $${grossPerks.toFixed(2)}/mo`}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold underline decoration-dotted">
            Details
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showBreakdown ? 'rotate-180' : ''}`}
            />
          </span>
        </div>

        <AnimatePresence>
          {showBreakdown && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mt-2 rounded-xl bg-[#FAFBF9] border border-[#E5EDE2] p-3 text-[11px] text-[#4D6153] space-y-1">
                <div className="flex justify-between">
                  <span>At {bowlsPerWeek} bowls/week (~$14.50 avg):</span>
                  <span className="font-mono font-semibold">${grossPerks.toFixed(2)} value</span>
                </div>
                <div className="flex justify-between">
                  <span>Effective monthly cost:</span>
                  <span className="font-mono">-${effectiveMonthlyFee.toFixed(2)}</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Interactive Feature List */}
      <ul className="mt-5 space-y-2 flex-1">
        {plan.features.map((feat) => {
          const isOpen = expandedFeature === feat;
          return (
            <li key={feat}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpandedFeature(isOpen ? null : feat);
                }}
                className="w-full flex items-start gap-2.5 text-left rounded-lg px-1.5 py-1 hover:bg-[#F2F7F0] transition-colors"
              >
                <Check className="w-4 h-4 text-[#4A7C59] shrink-0 mt-0.5" />
                <span className="text-sm text-[#354B3C] flex-1 leading-snug">{feat}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#7F9485] shrink-0 mt-1 transition-transform ${
                    isOpen ? 'rotate-180 text-[#4A7C59]' : ''
                  }`}
                />
              </button>
              <AnimatePresence>
                {isOpen && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden pl-8 pr-2 pb-1 text-xs text-[#5E7264] leading-relaxed"
                  >
                    {getFeatureHint(feat)}
                  </motion.p>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>

      {/* Action Button */}
      <button
        type="button"
        disabled={isCurrent}
        onClick={(e) => {
          e.stopPropagation();
          onJoin();
        }}
        className={`mt-7 w-full inline-flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-all ${
          isCurrent
            ? 'bg-[#E7F0E4] text-[#3B6647] cursor-default'
            : isSelected || plan.isPopular
            ? 'bg-gradient-to-r from-[#4A7C59] to-[#74A656] text-white shadow-sm hover:opacity-95'
            : 'bg-[#1D3124] text-white hover:bg-[#2B4735]'
        }`}
      >
        {!isCurrent && <Sparkles className="w-4 h-4" />}
        <span>{isCurrent ? 'Current Active Plan' : `Join ${plan.name}`}</span>
      </button>
    </motion.div>
  );
}
