import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Leaf,
  Sparkles,
  Truck,
  HeartHandshake,
  Crown,
  ArrowRight,
  Quote,
  SlidersHorizontal,
} from 'lucide-react';
import { getSalads, getIngredients, getMembershipPlans, subscribeMembership } from '@/src/services/api';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import HeroSection from '@/src/components/HeroSection';
import SaladCard from '@/src/components/SaladCard';
import SmartImage from '@/src/components/SmartImage';
import MembershipCard, { estimateMonthlyValue } from '@/src/components/MembershipCard';
import MembershipDemoModal from '@/src/components/MembershipDemoModal';
import { WavyDivider, OrganicBlobs } from '@/src/components/NatureDecor';
import { SaladCardSkeleton } from '@/src/components/LoadingSkeleton';
import type { Salad, Ingredient, MembershipPlan } from '@/src/types';

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Leaf,
    title: 'Choose Dawn-Washed Greens',
    description:
      'Start with triple-washed baby spinach, massaged Tuscan kale, crisp romaine, or warm tri-color quinoa.',
  },
  {
    step: '02',
    icon: Sparkles,
    title: 'Build With Live Macros',
    description:
      'Watch calories, protein, fiber, and your Salad Score respond in real time as toppings layer into your ceramic bowl.',
  },
  {
    step: '03',
    icon: Truck,
    title: 'Chilled & Sealed Fresh',
    description:
      'Cold-pressed dressings stay separate in compostable cups until the moment you toss at your desk or table.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'The Build Your Own Salad studio helped me hit 40g protein lunches without guessing calories. The greens arrive garden-crisp every day.',
    author: 'Elena Vance',
    role: 'Garden Member · Product Designer',
  },
  {
    quote:
      'Finally a salad spot that prioritizes real freshness over heavy sauces. The Lemon-Tahini swirl over crispy tofu is unreal.',
    author: 'Marcus Lin',
    role: 'Forest Member · Marathon Runner',
  },
  {
    quote:
      'Having automatic nut-allergy warnings built right into the bowl builder gives me complete peace of mind ordering for lunch.',
    author: 'Priya Kapoor',
    role: 'Sprout Member · Grad Student',
  },
];

export default function HomePage() {
  const { user, membership, refreshSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [featuredSalads, setFeaturedSalads] = useState<Salad[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [bowlsPerWeek, setBowlsPerWeek] = useState(3);
  const [selectedTierSlug, setSelectedTierSlug] = useState<'sprout' | 'garden' | 'forest'>('garden');
  const [modalPlan, setModalPlan] = useState<MembershipPlan | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      getSalads({ featuredOnly: true }),
      getIngredients(),
      getMembershipPlans(),
    ]).then(([saladsData, ingData, planData]) => {
      if (!active) return;
      setFeaturedSalads(saladsData.slice(0, 3));
      setIngredients(ingData);
      setPlans(planData);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const bestSlug = useMemo(() => {
    if (plans.length === 0) return 'garden';
    return [...plans].sort(
      (a, b) =>
        estimateMonthlyValue(b, bowlsPerWeek, billingCycle).netSavings -
        estimateMonthlyValue(a, bowlsPerWeek, billingCycle).netSavings
    )[0].slug;
  }, [plans, bowlsPerWeek, billingCycle]);

  const handleJoinPlan = (plan: MembershipPlan) => {
    if (!user) {
      showToast('Please sign in first to join a FreshFit membership.', 'info');
      navigate('/login', { state: { from: '/pricing' } });
      return;
    }
    setModalPlan(plan);
  };

  const handleConfirmDemo = async () => {
    if (!user || !modalPlan) return;
    setConfirming(true);
    try {
      await subscribeMembership(user.id, modalPlan.id, billingCycle);
      await refreshSession();
      showToast(`Welcome to ${modalPlan.name} Membership (Demo mode).`);
      setModalPlan(null);
      navigate('/member-dashboard');
    } catch (err: any) {
      showToast(err.message || 'Could not activate membership.', 'error');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* Auto-Scrolling Hero Carousel + Ingredient Marquee */}
      <HeroSection ingredients={ingredients} />

      {/* Freshness Priority Feature Section */}
      <section className="relative py-16 sm:py-20 leaf-pattern-bg">
        <OrganicBlobs />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-16">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 space-y-4"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E9F2E5] border border-[#CFE0C8] px-3.5 py-1 text-xs font-semibold text-[#3B6647]">
                <HeartHandshake className="w-3.5 h-3.5 text-[#4A7C59]" />
                <span>Freshness Is Our First Priority</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1D3124] leading-tight">
                Picked at peak ripeness, chilled to preserve every crunch
              </h2>
              <p className="text-sm sm:text-base text-[#4D6153] leading-relaxed">
                We partner with regional organic growers so leafy greens, berries, herbs, and
                heirloom tomatoes reach your bowl within 24 hours of harvest. Zero wilted bases,
                zero refined seed oils.
              </p>
              <div className="grid grid-cols-3 gap-4 pt-3">
                <div className="rounded-2xl bg-white/90 border border-[#E1EAE0] p-4">
                  <span className="font-display text-2xl font-semibold text-[#4A7C59] block">
                    24h
                  </span>
                  <span className="text-xs text-[#5B6F61]">Harvest to bowl</span>
                </div>
                <div className="rounded-2xl bg-white/90 border border-[#E1EAE0] p-4">
                  <span className="font-display text-2xl font-semibold text-[#4A7C59] block">
                    35+
                  </span>
                  <span className="text-xs text-[#5B6F61]">Whole ingredients</span>
                </div>
                <div className="rounded-2xl bg-white/90 border border-[#E1EAE0] p-4">
                  <span className="font-display text-2xl font-semibold text-[#4A7C59] block">
                    100%
                  </span>
                  <span className="text-xs text-[#5B6F61]">Cold-pressed oils</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6 grid grid-cols-2 gap-4"
            >
              <SmartImage
                slug="fresh-herbs-fruits"
                alt="Fresh seasonal herbs and orchard fruits"
                className="rounded-2xl aspect-[4/5] shadow-md"
              />
              <SmartImage
                slug="botanical-harvest"
                alt="Crisp green vegetables and avocado"
                className="rounded-2xl aspect-[4/5] shadow-md mt-8"
              />
            </motion.div>
          </div>

          {/* Featured Chef Salads */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#4A7C59]">
                Chef Signatures
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1D3124] mt-1">
                Today&rsquo;s Most Loved Bowls
              </h2>
            </div>
            <Link
              to="/menu"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A7C59] hover:text-[#2D4F38]"
            >
              <span>Explore full menu</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {loading
              ? [1, 2, 3].map((k) => <SaladCardSkeleton key={k} />)
              : featuredSalads.map((salad) => <SaladCard key={salad.id} salad={salad} />)}
          </div>
        </div>
      </section>

      {/* Wavy Divider -> Sunrise Peach to Cream Section */}
      <div className="bg-gradient-to-b from-[#FDF1E4] via-[#FBF5EA] to-[#F4F8F2]">
        <WavyDivider fillColor="#FDF1E4" flip className="-mt-1" />

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B66A43]">
              Crafted Your Way
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1D3124] mt-2">
              How FreshFit Works
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#55685A]">
              From morning farm wash to personalized macro tracking in three calm steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.45, delay: idx * 0.1 }}
                  className="rounded-2xl bg-white/95 border border-[#EAE2D3] p-7 shadow-xs"
                >
                  <div className="flex items-center justify-between mb-5">
                    <span className="w-11 h-11 rounded-2xl bg-[#EEF5EA] text-[#4A7C59] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#B66A43]">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#1D3124]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#586B5E] leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/builder"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
            >
              <Sparkles className="w-4 h-4" />
              <span>Build Your Own Salad</span>
            </Link>
          </div>
        </section>

        <WavyDivider fillColor="#FBF9F4" />
      </div>

      {/* Interactive Membership Preview (Sprout / Garden / Forest) */}
      <section className="py-16 sm:py-20 bg-[#FBF9F4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A7C59]">
              <Crown className="w-3.5 h-3.5 text-[#C67D4E]" />
              <span>FreshFit Memberships · Demo mode: no real payment</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1D3124] mt-2">
              Nourish Daily, Save Effortlessly
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#55685A]">
              Select a card, toggle billing, or slide your weekly bowl cadence to preview real-time
              savings.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
              <div className="inline-flex items-center rounded-2xl bg-white border border-[#DCE5D8] p-1.5 shadow-xs">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition-all ${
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
                  className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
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

              <div className="inline-flex items-center gap-3 rounded-2xl bg-white border border-[#DCE5D8] px-4 py-2 shadow-xs min-w-[235px]">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#4A7C59] shrink-0" />
                <div className="flex-1 text-left">
                  <div className="flex justify-between text-[11px] font-semibold text-[#4A5E50]">
                    <span>Bowls/week</span>
                    <span className="font-mono text-[#1D3124]">{bowlsPerWeek}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={7}
                    step={1}
                    value={bowlsPerWeek}
                    onChange={(e) => setBowlsPerWeek(Number(e.target.value))}
                    aria-label="Bowls per week savings estimator"
                    className="w-full accent-[#4A7C59] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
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
                  onJoin={() => handleJoinPlan(plan)}
                />
              );
            })}
          </div>
        </div>

        <MembershipDemoModal
          plan={modalPlan}
          billingCycle={billingCycle}
          confirming={confirming}
          onClose={() => setModalPlan(null)}
          onConfirm={handleConfirmDemo}
        />
      </section>

      {/* Calm Cafe Testimonials */}
      <section className="py-16 bg-gradient-to-br from-[#EEF5EC] via-[#F4F8F2] to-[#E6EFE4] border-t border-[#DEE8DA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1D3124]">
              Loved by Daily Salad Lovers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.author}
                className="rounded-2xl bg-white/95 border border-[#DFEAD9] p-6 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <Quote className="w-5 h-5 text-[#7CA982] mb-3" />
                  <p className="text-sm text-[#394D3F] leading-relaxed">{t.quote}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#ECF2EA]">
                  <span className="block text-sm font-semibold text-[#1D3124]">{t.author}</span>
                  <span className="block text-xs text-[#607465]">{t.role}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
