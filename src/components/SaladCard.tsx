import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus, Star, Flame } from 'lucide-react';
import SmartImage from '@/src/components/SmartImage';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useToast } from '@/src/context/ToastContext';
import type { Salad } from '@/src/types';

interface SaladCardProps {
  salad: Salad;
  badgeText?: string;
}

export default function SaladCard({ salad, badgeText }: SaladCardProps) {
  const { user, favoriteSaladIds, toggleFavorite } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const isFav = favoriteSaladIds.includes(salad.id);

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast('Sign in to save salads to your favorites.', 'info');
      return;
    }
    try {
      const added = await toggleFavorite(salad.id);
      showToast(
        added ? `Saved ${salad.name} to favorites.` : `Removed ${salad.name} from favorites.`,
        'info'
      );
    } catch (err: any) {
      showToast(err.message || 'Unable to update favorite.', 'error');
    }
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      itemType: 'salad',
      saladId: salad.id,
      name: salad.name,
      imageSlug: salad.imageSlug,
      pexelsQuery: salad.pexelsQuery,
      unitPrice: salad.price,
      calories: salad.calories,
      protein: salad.protein,
      carbs: salad.carbs,
      fat: salad.fat,
      quantity: 1,
    });
    showToast(`Added ${salad.name} to your cart.`);
  };

  return (
    <article className="group rounded-2xl bg-gradient-to-b from-white to-[#F7FAF5] border border-[#DFE8DC] overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col">
      <Link to={`/salads/${salad.slug}`} className="relative block aspect-[4/3] overflow-hidden">
        <SmartImage
          slug={salad.imageSlug}
          alt={salad.name}
          className="w-full h-full !rounded-none"
          imgClassName="group-hover:scale-105 transition-transform duration-500"
          overlayGradient
        />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {badgeText && (
              <span className="rounded-full bg-[#1D3124]/85 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-1">
                {badgeText}
              </span>
            )}
            {salad.dietTags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#FBF9F4]/92 backdrop-blur-sm text-[#2D4F38] text-[11px] font-semibold px-2.5 py-1 border border-white/70"
              >
                {tag}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={handleFavorite}
            aria-label={isFav ? `Remove ${salad.name} from favorites` : `Save ${salad.name} to favorites`}
            className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm border transition-colors shrink-0 ${
              isFav
                ? 'bg-[#D97A54] border-[#D97A54] text-white'
                : 'bg-white/85 border-white text-[#3F5647] hover:bg-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom Rating & Calories Overlay */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white font-medium">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/35 backdrop-blur-xs px-2.5 py-0.5 tabular-nums">
            <Flame className="w-3.5 h-3.5 text-[#F6C88B]" />
            {salad.calories} cal
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/35 backdrop-blur-xs px-2 py-0.5 tabular-nums">
            <Star className="w-3 h-3 text-[#F6C88B] fill-current" />
            {salad.ratingAvg.toFixed(1)}
          </span>
        </div>
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <Link to={`/salads/${salad.slug}`} className="block">
          <h3 className="font-display text-lg font-semibold text-[#1D3124] group-hover:text-[#4A7C59] transition-colors line-clamp-1">
            {salad.name}
          </h3>
        </Link>

        <p className="mt-1.5 text-xs text-[#5B6F61] line-clamp-2 leading-relaxed">
          {salad.description}
        </p>

        {/* Macros Row */}
        <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-xl bg-[#F2F6F0] px-2.5 py-2 text-center border border-[#E4EDE1]">
          <div>
            <span className="block text-[10px] uppercase tracking-wide text-[#6A7E70]">Protein</span>
            <span className="font-mono text-xs font-semibold text-[#1D3124] tabular-nums">
              {salad.protein}g
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wide text-[#6A7E70]">Carbs</span>
            <span className="font-mono text-xs font-semibold text-[#1D3124] tabular-nums">
              {salad.carbs}g
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wide text-[#6A7E70]">Fat</span>
            <span className="font-mono text-xs font-semibold text-[#1D3124] tabular-nums">
              {salad.fat}g
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wide text-[#6A7E70]">Fiber</span>
            <span className="font-mono text-xs font-semibold text-[#1D3124] tabular-nums">
              {salad.fiber}g
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-[#E6EEE3] flex items-center justify-between gap-2 mt-auto">
          <span className="font-mono text-lg font-semibold text-[#1D3124] tabular-nums">
            ${salad.price.toFixed(2)}
          </span>

          <button
            type="button"
            onClick={handleAddToCart}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#6E9E56] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add to Cart</span>
          </button>
        </div>
      </div>
    </article>
  );
}
