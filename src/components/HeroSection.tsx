import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Leaf,
} from 'lucide-react';
import SmartImage from '@/src/components/SmartImage';
import { FloatingLeavesLayer } from '@/src/components/NatureDecor';
import type { Ingredient } from '@/src/types';

interface HeroSlide {
  id: string;
  slug: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  tag: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    slug: 'hero-spread',
    eyebrow: 'Freshness Is Our First Priority',
    title: 'Dawn-Harvested Greens, Crafted for Your Goals',
    subtitle:
      'Every leaf is washed in cold mountain-filtered water, paired with whole-food proteins and cold-pressed dressings — never pre-dressed.',
    tag: 'Farm-to-Bowl within 24 Hours',
  },
  {
    id: 'slide-2',
    slug: 'botanical-harvest',
    eyebrow: 'Mindful Macro Nutrition',
    title: 'Build Your Own Salad, Layer by Fresh Layer',
    subtitle:
      'Watch real-time calories, protein, fiber, and Salad Score update live as you toss greens, seasonal fruits, and crisp seeds into your bowl.',
    tag: '35+ Whole-Food Ingredients',
  },
  {
    id: 'slide-3',
    slug: 'fresh-herbs-fruits',
    eyebrow: 'Connected With Nature',
    title: 'Crisp Herbs, Bright Citrus & Zero Compromises',
    subtitle:
      'Join Sprout, Garden, or Forest membership for daily automatic savings, free chilled delivery, and seasonal organic harvests.',
    tag: 'Up to 20% Member Savings',
  },
];

export default function HeroSection({ ingredients }: { ingredients: Ingredient[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  const activeSlide = HERO_SLIDES[activeIndex];
  const marqueeItems = ingredients.slice(0, 14);

  return (
    <section>
      {/* Full-Width Auto-Scrolling Botanical Hero */}
      <div
        className="relative min-h-[540px] sm:min-h-[600px] lg:min-h-[640px] overflow-hidden bg-[#1D3124]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSlide.id}
            initial={{ opacity: 0.25 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.25 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <div className="w-full h-full animate-ken-burns">
              <SmartImage
                slug={activeSlide.slug}
                alt={activeSlide.title}
                className="w-full h-full !rounded-none"
                priority
              />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Soft Mint-to-Cream-to-Lime Ambient Overlay + Readability Scrim */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(244, 249, 241, 0.92) 0%, rgba(251, 249, 244, 0.78) 42%, rgba(217, 237, 198, 0.32) 72%, rgba(29, 49, 36, 0.24) 100%)',
          }}
        />

        <FloatingLeavesLayer />

        {/* Content Container */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 min-h-[540px] sm:min-h-[600px] lg:min-h-[640px] flex items-center">
          <motion.div
            key={`card-${activeSlide.id}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl rounded-2xl bg-[#FBF9F4]/88 backdrop-blur-md border border-white/80 p-7 sm:p-9 shadow-[0_20px_50px_-18px_rgba(29,49,36,0.2)]"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-[#E9F2E5] border border-[#CFE0C8] px-3.5 py-1 text-xs font-semibold text-[#3B6647] mb-4">
              <Leaf className="w-3.5 h-3.5 text-[#4A7C59]" />
              <span>{activeSlide.eyebrow}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#1D3124] leading-[1.15] tracking-tight">
              {activeSlide.title}
            </h1>

            <p className="mt-4 text-sm sm:text-base text-[#4A5E50] leading-relaxed">
              {activeSlide.subtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/builder"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:shadow-md hover:opacity-95 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Build Your Own Salad</span>
              </Link>

              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-white/95 border border-[#D4E0D0] px-5 py-3.5 text-sm font-semibold text-[#1D3124] hover:border-[#4A7C59] hover:bg-white transition-colors"
              >
                <span>View Menu</span>
                <ArrowRight className="w-4 h-4 text-[#4A7C59]" />
              </Link>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E4ECE0] flex items-center justify-between text-xs text-[#5A6F60]">
              <span className="font-medium">{activeSlide.tag}</span>
              <span className="font-mono tabular-nums text-[#4A7C59]">
                0{activeIndex + 1} / 0{HERO_SLIDES.length}
              </span>
            </div>
          </motion.div>
        </div>

        {/* Prev / Next Arrows */}
        <div className="absolute bottom-6 right-6 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous hero slide"
            className="w-10 h-10 rounded-full bg-white/85 backdrop-blur-md border border-white text-[#1D3124] flex items-center justify-center shadow-sm hover:bg-white transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next hero slide"
            className="w-10 h-10 rounded-full bg-white/85 backdrop-blur-md border border-white text-[#1D3124] flex items-center justify-center shadow-sm hover:bg-white transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Slide Dot Indicators */}
        <div className="absolute bottom-7 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === activeIndex
                  ? 'w-7 bg-[#4A7C59]'
                  : 'w-2 bg-white/80 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Ingredient Marquee Strip */}
      {marqueeItems.length > 0 && (
        <div className="marquee-wrap border-y border-[#E3ECE0] bg-gradient-to-r from-[#F4F8F2] via-[#FBF9F4] to-[#FDF4EB] py-4 overflow-hidden">
          <div className="animate-marquee items-center gap-5 px-4">
            {[...marqueeItems, ...marqueeItems].map((ing, idx) => (
              <Link
                key={`${ing.id}-${idx}`}
                to="/builder"
                className="inline-flex items-center gap-3 rounded-full bg-white/95 border border-[#E2EBDF] pr-4 pl-1.5 py-1.5 shadow-xs hover:border-[#4A7C59]/40 transition-colors shrink-0"
              >
                <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 border border-[#DCE7D8]">
                  <SmartImage
                    slug={ing.slug}
                    alt={ing.name}
                    className="w-full h-full !rounded-full"
                  />
                </div>
                <div className="leading-tight">
                  <span className="text-xs font-semibold text-[#1D3124] block">
                    {ing.name}
                  </span>
                  <span className="text-[11px] font-mono text-[#627768] tabular-nums">
                    {ing.calories} cal · {ing.protein}g protein
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
