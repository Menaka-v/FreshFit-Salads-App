import { motion } from 'framer-motion';
import { Leaf } from 'lucide-react';

const PARTICLES = [
  { left: '8%', top: '18%', delay: 0, duration: 9, size: 16, rotate: 18 },
  { left: '24%', top: '68%', delay: 1.4, duration: 11, size: 14, rotate: -25 },
  { left: '78%', top: '22%', delay: 0.8, duration: 10, size: 18, rotate: 32 },
  { left: '88%', top: '72%', delay: 2.1, duration: 12, size: 15, rotate: -18 },
  { left: '52%', top: '12%', delay: 1.1, duration: 10.5, size: 13, rotate: 12 },
];

export function FloatingLeavesLayer({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {PARTICLES.map((p, idx) => (
        <motion.div
          key={idx}
          style={{ left: p.left, top: p.top }}
          className="absolute text-[#4A7C59]/20"
          initial={{ y: 0, x: 0, rotate: p.rotate, opacity: 0.25 }}
          animate={{
            y: [-10, 12, -10],
            x: [-6, 8, -6],
            rotate: [p.rotate, p.rotate + 18, p.rotate],
            opacity: [0.2, 0.45, 0.2],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: 'easeInOut',
          }}
        >
          <Leaf style={{ width: p.size, height: p.size }} />
        </motion.div>
      ))}
    </div>
  );
}

export function OrganicBlobs() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#DCE9D5]/55 blur-3xl" />
      <div className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-[#FCE6D2]/50 blur-3xl" />
      <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-[#E3EFE3]/55 blur-3xl" />
    </div>
  );
}

export function WavyDivider({
  fillColor = '#FBF9F4',
  flip = false,
  className = '',
}: {
  fillColor?: string;
  flip?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`w-full overflow-hidden leading-none pointer-events-none ${
        flip ? 'rotate-180' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className="w-full h-10 sm:h-14 block"
      >
        <path
          d="M0,36 C240,72 480,0 720,32 C960,64 1200,8 1440,38 L1440,72 L0,72 Z"
          fill={fillColor}
        />
      </svg>
    </div>
  );
}

export function SaladScoreMeter({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const feedback =
    clamped >= 90
      ? 'Exceptional balance of greens, fiber, and clean protein'
      : clamped >= 75
      ? 'Well-balanced nourishment with steady daily energy'
      : clamped >= 55
      ? 'Add a fresh protein or crunchy seed for extra balance'
      : 'Start layering fresh greens and proteins to boost balance';

  return (
    <div className="rounded-2xl bg-[#F4F8F2] border border-[#DCE7D9] p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Leaf className="w-4 h-4 text-[#4A7C59]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[#3F6349]">
            Salad Score
          </span>
        </div>
        <span className="font-mono text-base font-semibold text-[#1D3124] tabular-nums">
          {clamped}
          <span className="text-xs text-[#6B7D70]">/100</span>
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-[#E1EBE0] overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#4A7C59] via-[#6B9E5B] to-[#91BC58]"
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <p className="mt-2 text-xs text-[#54685B] leading-relaxed">{feedback}</p>
    </div>
  );
}
