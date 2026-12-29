import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  AlertTriangle,
  Plus,
  Minus,
  Heart,
  Check,
  ShoppingBag,
} from 'lucide-react';
import { getSaladBySlugOrId, getReviews, addReview } from '@/src/services/api';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useToast } from '@/src/context/ToastContext';
import SmartImage from '@/src/components/SmartImage';
import RecommendedSaladsStrip from '@/src/components/RecommendedSaladsStrip';
import type { Salad, Review } from '@/src/types';

export default function SaladDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, favoriteSaladIds, toggleFavorite } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [salad, setSalad] = useState<Salad | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    getSaladBySlugOrId(id).then(async (found) => {
      if (!active) return;
      setSalad(found);
      if (found) {
        const revList = await getReviews(found.id);
        if (active) setReviews(revList);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-14">
        <div className="h-96 rounded-2xl bg-[#EEF3EB] animate-pulse" />
      </div>
    );
  }

  if (!salad) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#1D3124]">Salad not found</h1>
        <Link
          to="/menu"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#4A7C59] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </Link>
      </div>
    );
  }

  const isFav = favoriteSaladIds.includes(salad.id);
  const userAllergies = (user?.allergies || []).map((a) => a.toLowerCase());
  const matchedAllergens = salad.allergens.filter((a) =>
    userAllergies.includes(a.toLowerCase())
  );

  const handleAdd = () => {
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
      quantity,
      notes: notes.trim() || undefined,
    });
    showToast(`Added ${quantity} × ${salad.name} to your cart.`);
  };

  const handleFavorite = async () => {
    if (!user) {
      showToast('Sign in to save salads to your favorites.', 'info');
      return;
    }
    try {
      const added = await toggleFavorite(salad.id);
      showToast(added ? 'Saved to favorites.' : 'Removed from favorites.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Unable to update favorite.', 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingReview(true);
    const created = await addReview(
      salad.id,
      user?.name || 'FreshFit Guest',
      rating,
      comment
    );
    setReviews((prev) => [created, ...prev]);
    setComment('');
    setSubmittingReview(false);
    showToast('Thank you for sharing your review.');
  };

  return (
    <div className="min-h-screen leaf-pattern-bg py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/menu"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4A7C59] hover:text-[#1D3124] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Menu</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white rounded-2xl border border-[#DFEAD9] p-6 sm:p-8 shadow-xs">
          {/* Left Photo */}
          <div className="lg:col-span-6">
            <SmartImage
              slug={salad.imageSlug}
              alt={salad.name}
              className="rounded-2xl aspect-[4/3] w-full shadow-sm"
              priority
            />

            {/* Nutrition Panel */}
            <div className="mt-5 rounded-2xl bg-[#F5F9F3] border border-[#DFE9DC] p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4A7C59] mb-3">
                Verified Nutrition Facts (Per Bowl)
              </h2>
              <div className="grid grid-cols-5 gap-2 text-center">
                {[
                  { label: 'Calories', value: `${salad.calories}` },
                  { label: 'Protein', value: `${salad.protein}g` },
                  { label: 'Carbs', value: `${salad.carbs}g` },
                  { label: 'Fat', value: `${salad.fat}g` },
                  { label: 'Fiber', value: `${salad.fiber}g` },
                ].map((n) => (
                  <div key={n.label} className="rounded-xl bg-white border border-[#E4EDE1] py-2.5">
                    <span className="block text-[11px] text-[#667B6B]">{n.label}</span>
                    <span className="font-mono text-sm font-semibold text-[#1D3124] tabular-nums">
                      {n.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Details */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {salad.dietTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#EDF5EA] border border-[#D4E3CE] px-3 py-1 text-xs font-semibold text-[#3B6647]"
                >
                  {tag}
                </span>
              ))}
              <span className="inline-flex items-center gap-1 ml-auto text-xs font-semibold text-[#1D3124]">
                <Star className="w-4 h-4 text-[#D99A4E] fill-current" />
                {salad.ratingAvg.toFixed(1)} ({reviews.length} reviews)
              </span>
            </div>

            <h1 className="font-display text-3xl font-semibold text-[#1D3124]">{salad.name}</h1>
            <p className="mt-3 text-sm sm:text-base text-[#506456] leading-relaxed">
              {salad.description}
            </p>

            {/* Allergen Warning */}
            {matchedAllergens.length > 0 ? (
              <div className="mt-4 rounded-xl bg-[#FDF2EC] border border-[#EBC7B2] p-3.5 flex items-start gap-2.5 text-sm text-[#8E3F21]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Allergen Alert:</strong> Contains{' '}
                  {matchedAllergens.join(', ')}, which matches your saved profile allergies.
                </span>
              </div>
            ) : (
              salad.allergens.length > 0 && (
                <div className="mt-4 text-xs text-[#647869]">
                  Contains allergens: <strong className="capitalize">{salad.allergens.join(', ')}</strong>
                </div>
              )
            )}

            {/* Ingredients List */}
            <div className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4A7C59] mb-2.5">
                Fresh Whole-Food Ingredients
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {salad.ingredients.map((ing) => (
                  <div
                    key={ing}
                    className="flex items-center gap-2 rounded-xl bg-[#F7FAF5] border border-[#E5EDE2] px-3 py-2 text-xs font-medium text-[#2A4232]"
                  >
                    <Check className="w-3.5 h-3.5 text-[#4A7C59] shrink-0" />
                    <span>{ing}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="mt-5">
              <label className="block text-xs font-semibold text-[#3C5344] mb-1.5">
                Kitchen Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., dressing on the side, light pepper"
                className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1D3124] focus:outline-none focus:border-[#4A7C59]"
              />
            </div>

            {/* Purchase Row */}
            <div className="mt-6 pt-5 border-t border-[#E6EEE3] flex flex-wrap items-center justify-between gap-4 mt-auto">
              <div>
                <span className="text-xs text-[#65796A] block">Price per bowl</span>
                <span className="font-mono text-2xl font-semibold text-[#1D3124] tabular-nums">
                  ${(salad.price * quantity).toFixed(2)}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="inline-flex items-center rounded-xl border border-[#DCE5D8] bg-[#FAFBF9]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-2.5 text-[#3F5647] hover:text-[#1D3124]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-3 font-mono text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="p-2.5 text-[#3F5647] hover:text-[#1D3124]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleFavorite}
                  aria-label="Save to favorites"
                  className={`p-3 rounded-xl border transition-colors ${
                    isFav
                      ? 'bg-[#D97A54] border-[#D97A54] text-white'
                      : 'border-[#DCE5D8] bg-white text-[#4B5E51] hover:border-[#4A7C59]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <section className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-[#DFEAD9] p-6 h-fit">
            <h2 className="font-display text-xl font-semibold text-[#1D3124]">
              Leave a Fresh Review
            </h2>
            <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A5E50] mb-1.5">Rating</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setRating(num)}
                      className="p-1"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          num <= rating ? 'text-[#D99A4E] fill-current' : 'text-[#D7E2D4]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5E50] mb-1.5">
                  Your notes
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how fresh the greens and dressing tasted..."
                  className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] p-3 text-sm text-[#1D3124] focus:outline-none focus:border-[#4A7C59]"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview || !comment.trim()}
                className="w-full rounded-xl bg-[#4A7C59] py-2.5 text-sm font-semibold text-white disabled:opacity-50 hover:bg-[#3B6849] transition-colors"
              >
                Post Review
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1D3124]">
              Guest Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6 text-sm text-[#607465]">
                No reviews yet for this bowl — be the first to taste and share.
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl bg-white border border-[#DFEAD9] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#1D3124]">{rev.userName}</span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 text-[#D99A4E] fill-current" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#4D6153] leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </section>

        <RecommendedSaladsStrip title="Similar Bowls You Might Enjoy" />
      </div>
    </div>
  );
}
