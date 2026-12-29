import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, Sparkles, RotateCcw, Heart } from 'lucide-react';
import { getSalads } from '@/src/services/api';
import { useAuth } from '@/src/context/AuthContext';
import SaladCard from '@/src/components/SaladCard';
import RecommendedSaladsStrip from '@/src/components/RecommendedSaladsStrip';
import { SaladCardSkeleton } from '@/src/components/LoadingSkeleton';
import type { Salad } from '@/src/types';

const DIET_FILTERS = ['All', 'Vegan', 'Keto', 'Low-Carb', 'High-Protein', 'Gluten-Free'];

export default function MenuPage() {
  const { user, favoriteSaladIds } = useAuth();
  const [salads, setSalads] = useState<Salad[]>([]);
  const [loading, setLoading] = useState(true);
  const [diet, setDiet] = useState('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [maxCalories, setMaxCalories] = useState(650);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'popularity' | 'price-asc' | 'price-desc' | 'calories-asc'>(
    'popularity'
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    getSalads({
      diet,
      maxCalories: maxCalories < 650 ? maxCalories : undefined,
      search,
      sort,
    }).then((data) => {
      if (!active) return;
      setSalads(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [diet, maxCalories, search, sort]);

  const resetFilters = () => {
    setDiet('All');
    setFavoritesOnly(false);
    setMaxCalories(650);
    setSearch('');
    setSort('popularity');
  };

  const visibleSalads = favoritesOnly
    ? salads.filter((s) => favoriteSaladIds.includes(s.id))
    : salads;

  return (
    <div className="min-h-screen leaf-pattern-bg py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A7C59]">
              Seasonal Chef Kitchen
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1D3124] mt-1">
              Fresh Diet Salad Menu
            </h1>
            <p className="mt-2 text-sm text-[#54685A] max-w-2xl">
              Every bowl is prepared to order with verified macros and cold-pressed dressings.
            </p>
          </div>
          <Link
            to="/builder"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 self-start md:self-auto"
          >
            <Sparkles className="w-4 h-4" />
            <span>Build Your Own Salad</span>
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="rounded-2xl bg-white/95 border border-[#E0E9DC] p-5 shadow-xs mb-8 space-y-4">
          <div className="flex flex-col lg:flex-row gap-4 justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#6B7F71] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search greens, salmon, quinoa, paneer..."
                className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] pl-10 pr-4 py-2.5 text-sm text-[#1D3124] placeholder:text-[#7E9083] focus:outline-none focus:border-[#4A7C59]"
              />
            </div>

            {/* Calorie Slider & Sort */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3 min-w-[220px]">
                <SlidersHorizontal className="w-4 h-4 text-[#4A7C59] shrink-0" />
                <div className="flex-1">
                  <div className="flex justify-between text-xs text-[#4C6152] mb-1">
                    <span>Max Calories</span>
                    <span className="font-mono font-semibold text-[#1D3124] tabular-nums">
                      {maxCalories >= 650 ? 'Any' : `${maxCalories} cal`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={300}
                    max={650}
                    step={25}
                    value={maxCalories}
                    onChange={(e) => setMaxCalories(Number(e.target.value))}
                    className="w-full accent-[#4A7C59] cursor-pointer"
                  />
                </div>
              </div>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as any)}
                aria-label="Sort salads"
                className="rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#1D3124] focus:outline-none focus:border-[#4A7C59]"
              >
                <option value="popularity">Sort: Most Popular</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="calories-asc">Calories: Lowest First</option>
              </select>
            </div>
          </div>

          {/* Diet Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EDF3EA]">
            <div className="flex flex-wrap gap-2">
              {DIET_FILTERS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setDiet(tag)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    diet === tag
                      ? 'bg-[#4A7C59] text-white shadow-xs'
                      : 'bg-[#F2F6F0] text-[#3F5747] hover:bg-[#E5EEE2]'
                  }`}
                >
                  {tag}
                </button>
              ))}
              {user && (
                <button
                  type="button"
                  onClick={() => setFavoritesOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    favoritesOnly
                      ? 'bg-[#D97A54] text-white shadow-xs'
                      : 'bg-[#FDF3EE] text-[#9A5236] hover:bg-[#FBE6DC]'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
                  <span>My Favorites ({favoriteSaladIds.length})</span>
                </button>
              )}
            </div>

            {(diet !== 'All' || favoritesOnly || maxCalories < 650 || search) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A7C59] hover:text-[#2D4F38]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Salad Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SaladCardSkeleton key={i} />
            ))}
          </div>
        ) : visibleSalads.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E0E9DC] p-12 text-center">
            <p className="font-display text-xl text-[#1D3124]">No bowls match those filters</p>
            <p className="mt-2 text-sm text-[#5B6F61]">
              Try increasing your calorie limit or clearing the search term.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-[#4A7C59] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Show All Salads
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleSalads.map((salad) => (
              <SaladCard key={salad.id} salad={salad} />
            ))}
          </div>
        )}

        {/* Personalized Recommendations */}
        <RecommendedSaladsStrip />
      </div>
    </div>
  );
}
