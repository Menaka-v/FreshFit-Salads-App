import { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { getRecommendedSalads } from '@/src/services/api';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import SaladCard from '@/src/components/SaladCard';
import type { SaladRecommendation } from '@/src/types';

export default function RecommendedSaladsStrip({
  title = 'You might also like',
  subtitle = 'Curated from your dietary preferences, past bowls, and current cart.',
  limit = 4,
}: {
  title?: string;
  subtitle?: string;
  limit?: number;
}) {
  const { user } = useAuth();
  const { items } = useCart();
  const [recs, setRecs] = useState<SaladRecommendation[]>([]);

  const cartSaladIdsKey = items
    .map((i) => i.saladId)
    .filter(Boolean)
    .join(',');

  useEffect(() => {
    let active = true;
    const cartSaladIds = items.map((i) => i.saladId).filter((id): id is string => Boolean(id));

    getRecommendedSalads({
      userId: user?.id,
      dietaryPreferences: user?.dietaryPreferences,
      allergies: user?.allergies,
      cartSaladIds,
      limit,
    }).then((result) => {
      if (active) setRecs(result);
    });

    return () => {
      active = false;
    };
  }, [user?.id, user?.dietaryPreferences, user?.allergies, cartSaladIdsKey, limit, items]);

  if (recs.length === 0) return null;

  return (
    <section className="py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-7">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A7C59] mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Personalized Picks</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1D3124]">
            {title}
          </h2>
          <p className="mt-1 text-sm text-[#5B6F61]">{subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {recs.map((rec) => (
          <SaladCard key={rec.salad.id} salad={rec.salad} badgeText={rec.reason} />
        ))}
      </div>
    </section>
  );
}
