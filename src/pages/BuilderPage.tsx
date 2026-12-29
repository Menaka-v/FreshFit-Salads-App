import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Leaf,
  Sparkles,
  Shuffle,
  Check,
  AlertTriangle,
  Plus,
  Minus,
  Heart,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  getIngredients,
  getComplementaryPairings,
  getFavoriteCustomSalads,
  saveCustomSalad,
  deleteCustomSalad,
} from '@/src/services/api';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useToast } from '@/src/context/ToastContext';
import SmartImage from '@/src/components/SmartImage';
import { SaladScoreMeter } from '@/src/components/NatureDecor';
import RecommendedSaladsStrip from '@/src/components/RecommendedSaladsStrip';
import type {
  Ingredient,
  IngredientCategory,
  IngredientPairing,
  CustomSalad,
} from '@/src/types';

const STEPS: { key: IngredientCategory | 'size'; label: string; hint: string }[] = [
  { key: 'base', label: 'Base', hint: 'Select 1–2 fresh bases' },
  { key: 'protein', label: 'Protein', hint: 'Choose clean protein' },
  { key: 'veggie', label: 'Veggies', hint: 'Layer crisp garden veggies' },
  { key: 'topping', label: 'Toppings', hint: 'Add seeds, berries & cheese' },
  { key: 'dressing', label: 'Dressing', hint: 'Pick a cold-pressed swirl' },
  { key: 'size', label: 'Bowl Size', hint: 'Portion & special notes' },
];

const SIZE_META: Record<
  'small' | 'regular' | 'large',
  { label: string; multiplier: number; note: string }
> = {
  small: { label: 'Small', multiplier: 0.85, note: 'Light side bowl (0.85×)' },
  regular: { label: 'Regular', multiplier: 1.0, note: 'Balanced lunch portion (1×)' },
  large: { label: 'Large', multiplier: 1.25, note: 'Generous recovery bowl (1.25×)' },
};

const GOAL_PRESETS: Record<
  string,
  { label: string; suggestedName: string; slugs: string[] }
> = {
  'Weight Loss': {
    label: 'Weight Loss',
    suggestedName: 'Dewy Meadow Light Bowl',
    slugs: [
      'baby-spinach',
      'herb-grilled-chicken',
      'english-cucumber',
      'cherry-tomatoes',
      'sugar-snap-peas',
      'mint-citrus-cold-press',
    ],
  },
  'Muscle Gain': {
    label: 'Muscle Gain',
    suggestedName: 'Harvest Strength Power Bowl',
    slugs: [
      'tri-color-quinoa',
      'herb-grilled-chicken',
      'soft-boiled-egg',
      'shelled-edamame',
      'ripe-avocado',
      'organic-hemp-hearts',
      'greek-yogurt-caesar',
    ],
  },
  Keto: {
    label: 'Keto',
    suggestedName: 'Golden Avocado Keto Bowl',
    slugs: [
      'arugula-greens',
      'wild-seared-salmon',
      'ripe-avocado',
      'feta-crumbles',
      'pumpkin-seeds',
      'lemon-herb-vinaigrette',
    ],
  },
  Vegan: {
    label: 'Vegan',
    suggestedName: 'Sunlit Rainbow Botanical Bowl',
    slugs: [
      'massaged-kale',
      'crispy-sesame-tofu',
      'purple-cabbage',
      'shelled-edamame',
      'pomegranate-arils',
      'lemon-tahini-swirl',
    ],
  },
};

const MAGIC_MESSAGES = [
  'Selecting the freshest leaves...',
  'Tossing it together...',
  'Adding a touch of magic...',
  'Your salad is ready',
];

// Deterministic radial slot positions for visual ingredients inside top-down ceramic bowl
function getBowlCoordinate(index: number, layerOrder: number) {
  const angle = (index * 137.5 * Math.PI) / 180;
  const radius = layerOrder === 0 ? 18 + (index % 3) * 18 : 22 + ((index * 17) % 52);
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius;
  const rotate = ((index * 37) % 36) - 18;
  return { x, y, rotate };
}

function computeSaladScore(selected: Ingredient[]): number {
  if (selected.length === 0) return 35;
  const cats = new Set(selected.map((i) => i.category));
  const fiber = selected.reduce((s, i) => s + i.fiber, 0);
  const protein = selected.reduce((s, i) => s + i.protein, 0);
  let score = 48;
  if (cats.has('base')) score += 12;
  if (cats.has('protein')) score += 14;
  if (cats.has('veggie')) score += 10;
  if (cats.has('topping')) score += 6;
  if (cats.has('dressing')) score += 4;
  if (protein >= 22) score += 4;
  if (fiber >= 6) score += 4;
  return Math.min(99, score);
}

export default function BuilderPage() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [activeStep, setActiveStep] = useState<IngredientCategory | 'size'>('base');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [size, setSize] = useState<'small' | 'regular' | 'large'>('regular');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [activeGoal, setActiveGoal] = useState<string>('');
  const [pairings, setPairings] = useState<IngredientPairing[]>([]);
  const [favorites, setFavorites] = useState<CustomSalad[]>([]);
  const [presetSparkle, setPresetSparkle] = useState(false);

  // Magic Sequence Modal State
  const [magicOpen, setMagicOpen] = useState(false);
  const [magicPhase, setMagicPhase] = useState<'animating' | 'revealed'>('animating');
  const [magicMessageIndex, setMagicMessageIndex] = useState(0);
  const [customName, setCustomName] = useState('Green Glow Bowl');

  useEffect(() => {
    getIngredients().then((list) => {
      setIngredients(list);
      const defaultSlugs = [
        'baby-spinach',
        'herb-grilled-chicken',
        'ripe-avocado',
        'cherry-tomatoes',
        'pumpkin-seeds',
        'lemon-herb-vinaigrette',
      ];
      setSelectedIds((prev) => {
        if (prev.length > 0 && prev.some((id) => list.some((i) => i.id === id))) {
          return prev;
        }
        return list.filter((i) => defaultSlugs.includes(i.slug)).map((i) => i.id);
      });
    });
  }, []);

  useEffect(() => {
    if (user) {
      getFavoriteCustomSalads(user.id).then(setFavorites);
    } else {
      setFavorites([]);
    }
  }, [user?.id]);

  useEffect(() => {
    if (ingredients.length === 0) return;
    getComplementaryPairings({
      selectedIngredientIds: selectedIds,
      goal: activeGoal || undefined,
      allergies: user?.allergies,
    }).then(setPairings);
  }, [selectedIds, activeGoal, user?.allergies, ingredients.length]);

  const selectedIngredients = useMemo(() => {
    const order: Record<IngredientCategory, number> = {
      base: 0,
      protein: 1,
      veggie: 2,
      topping: 3,
      dressing: 4,
    };
    return ingredients
      .filter((i) => selectedIds.includes(i.id))
      .sort((a, b) => order[a.category] - order[b.category]);
  }, [ingredients, selectedIds]);

  const selectedDressing = selectedIngredients.find((i) => i.category === 'dressing');
  const bowlVisualIngredients = selectedIngredients.filter((i) => i.category !== 'dressing');

  const multiplier = SIZE_META[size].multiplier;
  const totals = useMemo(() => {
    const raw = selectedIngredients.reduce(
      (acc, item) => ({
        price: acc.price + item.price,
        calories: acc.calories + item.calories,
        protein: acc.protein + item.protein,
        carbs: acc.carbs + item.carbs,
        fat: acc.fat + item.fat,
        fiber: acc.fiber + item.fiber,
      }),
      { price: 0, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    );
    return {
      price: Number((raw.price * multiplier).toFixed(2)),
      calories: Math.round(raw.calories * multiplier),
      protein: Number((raw.protein * multiplier).toFixed(1)),
      carbs: Number((raw.carbs * multiplier).toFixed(1)),
      fat: Number((raw.fat * multiplier).toFixed(1)),
      fiber: Number((raw.fiber * multiplier).toFixed(1)),
    };
  }, [selectedIngredients, multiplier]);

  const saladScore = useMemo(() => computeSaladScore(selectedIngredients), [selectedIngredients]);

  const allAllergens = useMemo(
    () => Array.from(new Set(selectedIngredients.flatMap((i) => i.allergens))),
    [selectedIngredients]
  );

  const userAllergies = (user?.allergies || []).map((a) => a.toLowerCase());
  const conflictingAllergens = allAllergens.filter((a) =>
    userAllergies.includes(a.toLowerCase())
  );

  const toggleIngredient = (ing: Ingredient) => {
    setSelectedIds((prev) => {
      if (prev.includes(ing.id)) {
        return prev.filter((id) => id !== ing.id);
      }
      // Dressing is single-select so the swirl stays distinct
      if (ing.category === 'dressing') {
        const withoutDressing = prev.filter(
          (id) => ingredients.find((x) => x.id === id)?.category !== 'dressing'
        );
        return [...withoutDressing, ing.id];
      }
      return [...prev, ing.id];
    });
  };

  const applyGoalPreset = (goalKey: string) => {
    const preset = GOAL_PRESETS[goalKey];
    if (!preset) return;
    const ids = ingredients
      .filter((i) => preset.slugs.includes(i.slug))
      .map((i) => i.id);
    setSelectedIds(ids);
    setActiveGoal(goalKey);
    setCustomName(preset.suggestedName);
    setPresetSparkle(true);
    setTimeout(() => setPresetSparkle(false), 900);
    showToast(`Applied ${goalKey} preset.`);
  };

  const handleSurpriseMe = () => {
    const safe = ingredients.filter(
      (i) => !i.allergens.some((a) => userAllergies.includes(a.toLowerCase()))
    );
    const pick = (cat: IngredientCategory, count: number) => {
      const pool = [...safe.filter((i) => i.category === cat)].sort(() => Math.random() - 0.5);
      return pool.slice(0, count).map((i) => i.id);
    };
    const nextIds = [
      ...pick('base', 1),
      ...pick('protein', 1),
      ...pick('veggie', 3),
      ...pick('topping', 2),
      ...pick('dressing', 1),
    ];
    setSelectedIds(nextIds);
    setCustomName('Chef Meadow Surprise');
    setPresetSparkle(true);
    setTimeout(() => setPresetSparkle(false), 800);
    showToast('Tossed a fresh allergy-safe surprise bowl!');
  };

  // Start the calm "Create My Magic Salad" sequence
  const startMagicSequence = () => {
    if (selectedIngredients.length === 0) {
      showToast('Select at least one green or topping first.', 'info');
      return;
    }
    setMagicOpen(true);
    setMagicPhase('animating');
    setMagicMessageIndex(0);

    const suggested =
      activeGoal && GOAL_PRESETS[activeGoal]
        ? GOAL_PRESETS[activeGoal].suggestedName
        : 'Green Glow Bowl';
    setCustomName(suggested);
  };

  useEffect(() => {
    if (!magicOpen || magicPhase !== 'animating') return;
    const timers: ReturnType<typeof setTimeout>[] = [
      setTimeout(() => setMagicMessageIndex(1), 850),
      setTimeout(() => setMagicMessageIndex(2), 1700),
      setTimeout(() => setMagicMessageIndex(3), 2550),
      setTimeout(() => setMagicPhase('revealed'), 3250),
    ];
    return () => timers.forEach(clearTimeout);
  }, [magicOpen, magicPhase]);

  const handleAddBowlToCart = (bowlName = customName || 'Custom FreshFit Bowl') => {
    if (selectedIngredients.length === 0) {
      showToast('Select at least one ingredient to add to cart.', 'info');
      return;
    }
    const primaryImg = selectedIngredients.find((i) => i.category === 'protein') || selectedIngredients[0];
    addItem({
      itemType: 'custom',
      name: bowlName.trim() || 'Green Glow Bowl',
      imageSlug: primaryImg?.slug || 'botanical-harvest',
      pexelsQuery: primaryImg?.pexelsQuery || 'fresh organic salad bowl',
      unitPrice: totals.price,
      calories: totals.calories,
      protein: totals.protein,
      carbs: totals.carbs,
      fat: totals.fat,
      quantity,
      notes: notes.trim() || undefined,
      customSummary: `${SIZE_META[size].label} · ${selectedIngredients
        .map((i) => i.name)
        .join(', ')}`,
    });
    setMagicOpen(false);
    showToast(`Added "${bowlName}" to your cart.`);
  };

  const handleSaveFavorite = async (bowlName = customName) => {
    if (!user) {
      showToast('Sign in to save custom bowls to your favorites.', 'info');
      return;
    }
    try {
      const saved = await saveCustomSalad({
        userId: user.id,
        name: bowlName.trim() || 'Green Glow Bowl',
        size,
        ingredientIds: selectedIds,
        ingredientNames: selectedIngredients.map((i) => i.name),
        totalPrice: totals.price,
        totalCalories: totals.calories,
        totalProtein: totals.protein,
        totalCarbs: totals.carbs,
        totalFat: totals.fat,
        totalFiber: totals.fiber,
        allergens: allAllergens,
        saladScore,
        notes,
      });
      setFavorites((prev) => [saved, ...prev]);
      showToast(`Saved "${saved.name}" to your custom favorites.`);
    } catch (err: any) {
      showToast(err.message || 'Could not save custom bowl.', 'error');
    }
  };

  const loadFavorite = (fav: CustomSalad) => {
    setSelectedIds(fav.ingredientIds);
    setSize(fav.size);
    setNotes(fav.notes || '');
    setCustomName(fav.name);
    showToast(`Loaded "${fav.name}" into your bowl.`);
  };

  const stepIngredients =
    activeStep === 'size' ? [] : ingredients.filter((i) => i.category === activeStep);

  return (
    <div className="min-h-screen leaf-pattern-bg py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Goal Presets */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A7C59] mb-1.5">
              <Leaf className="w-3.5 h-3.5" />
              <span>Interactive Botanical Studio</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1D3124]">
              Build Your Own Salad
            </h1>
            <p className="mt-1.5 text-sm text-[#55685A]">
              Layer fresh greens, proteins, orchard toppings, and cold-pressed dressings with live
              macro balance.
            </p>
          </div>

          {/* Dietary Presets + Surprise Me */}
          <div className="flex flex-wrap items-center gap-2">
            {Object.keys(GOAL_PRESETS).map((goalKey) => (
              <button
                key={goalKey}
                type="button"
                onClick={() => applyGoalPreset(goalKey)}
                className={`rounded-full px-3.5 py-2 text-xs font-semibold border transition-all ${
                  activeGoal === goalKey
                    ? 'bg-[#4A7C59] border-[#4A7C59] text-white shadow-xs'
                    : 'bg-white border-[#DCE5D8] text-[#3B5243] hover:border-[#4A7C59]'
                }`}
              >
                {goalKey}
              </button>
            ))}
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF1E4] border border-[#ECCFB1] px-4 py-2 text-xs font-semibold text-[#8A4D26] hover:bg-[#FAE7D4] transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Surprise Me</span>
            </button>
          </div>
        </div>

        {/* Leaf-Icon 6-Step Progress Trail */}
        <div className="rounded-2xl bg-white/95 border border-[#DFEAD9] p-3 mb-7 overflow-x-auto">
          <div className="flex items-center justify-between min-w-[620px] gap-2">
            {STEPS.map((st, idx) => {
              const isActive = activeStep === st.key;
              const count =
                st.key === 'size'
                  ? 1
                  : selectedIngredients.filter((i) => i.category === st.key).length;
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setActiveStep(st.key)}
                  className={`flex-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#4A7C59] to-[#6E9E56] text-white shadow-xs'
                      : 'hover:bg-[#F3F7F1] text-[#354B3C]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#EAF2E6] text-[#4A7C59]'
                    }`}
                  >
                    <Leaf className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold truncate">
                      {idx + 1}. {st.label}
                    </span>
                    <span
                      className={`block text-[10px] truncate ${
                        isActive ? 'text-white/85' : 'text-[#6D8072]'
                      }`}
                    >
                      {st.key === 'size' ? SIZE_META[size].label : `${count} selected`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 3-Zone Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left: Ingredient Picker (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-white border border-[#DFEAD9] p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#1D3124]">
                    {STEPS.find((s) => s.key === activeStep)?.label}
                  </h2>
                  <p className="text-xs text-[#607465]">
                    {STEPS.find((s) => s.key === activeStep)?.hint}
                  </p>
                </div>
                <span className="text-xs font-mono text-[#4A7C59] bg-[#EEF5EA] px-2.5 py-1 rounded-full">
                  {activeStep === 'size' ? 'Step 6/6' : `${stepIngredients.length} options`}
                </span>
              </div>

              {activeStep === 'size' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {(['small', 'regular', 'large'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSize(sz)}
                        className={`rounded-2xl p-4 border text-left transition-all ${
                          size === sz
                            ? 'bg-[#EEF5EA] border-[#4A7C59] shadow-xs'
                            : 'bg-[#FAFBF9] border-[#DCE5D8] hover:border-[#4A7C59]/50'
                        }`}
                      >
                        <span className="block text-sm font-semibold text-[#1D3124]">
                          {SIZE_META[sz].label}
                        </span>
                        <span className="block text-[11px] text-[#5B6F61] mt-1">
                          {SIZE_META[sz].note}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#3C5344] mb-1.5">
                      Special Preparation Notes
                    </label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g., extra crisp greens, light dressing on the side..."
                      className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] p-3 text-sm text-[#1D3124] focus:outline-none focus:border-[#4A7C59]"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {stepIngredients.map((ing) => {
                    const isSelected = selectedIds.includes(ing.id);
                    const hasAllergyAlert = ing.allergens.some((a) =>
                      userAllergies.includes(a.toLowerCase())
                    );
                    return (
                      <button
                        key={ing.id}
                        type="button"
                        onClick={() => toggleIngredient(ing)}
                        className={`group relative rounded-2xl p-3 border text-center transition-all flex flex-col items-center ${
                          isSelected
                            ? 'bg-[#F0F7EE] border-[#4A7C59] ring-2 ring-[#4A7C59]/25 shadow-sm'
                            : 'bg-[#FAFBF9] border-[#E1EAE0] hover:border-[#7CA982] hover:bg-white'
                        }`}
                      >
                        {/* Circular ~72px Photo */}
                        <div className="relative w-[72px] h-[72px] rounded-full overflow-hidden border-2 border-white shadow-sm mb-2.5 group-hover:scale-105 transition-transform">
                          <SmartImage
                            slug={ing.slug}
                            alt={ing.name}
                            className="w-full h-full !rounded-full"
                          />
                        </div>

                        {isSelected && (
                          <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#4A7C59] text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3 h-3" />
                          </span>
                        )}

                        {hasAllergyAlert && (
                          <span
                            title={`Contains ${ing.allergens.join(', ')}`}
                            className="absolute top-2 left-2 w-5 h-5 rounded-full bg-[#D97A54] text-white flex items-center justify-center"
                          >
                            <AlertTriangle className="w-3 h-3" />
                          </span>
                        )}

                        <span className="text-xs font-semibold text-[#1D3124] leading-snug line-clamp-2">
                          {ing.name}
                        </span>
                        <span className="mt-1 font-mono text-[11px] text-[#5D7263] tabular-nums">
                          +${ing.price.toFixed(2)} · {ing.calories} cal
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Complementary Ingredient Pairings */}
            {pairings.length > 0 && (
              <div className="rounded-2xl bg-gradient-to-br from-[#F4F8F2] to-white border border-[#DCE7D8] p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-[#4A7C59]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3B6647]">
                    Complementary Pairings
                  </h3>
                </div>
                <div className="space-y-2">
                  {pairings.map((p) => (
                    <div
                      key={p.ingredient.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-white border border-[#E4EDE1] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-[#1D3124] truncate">
                          {p.ingredient.name}
                        </span>
                        <span className="block text-[11px] text-[#607465] truncate">
                          {p.reason}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleIngredient(p.ingredient)}
                        className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#EEF5EA] hover:bg-[#DFECD9] px-2.5 py-1.5 text-xs font-semibold text-[#2E523A]"
                      >
                        <Plus className="w-3 h-3" />
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Center: Top-Down Ceramic Bowl Visualization (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-[#DFD5C3] linen-table-surface p-6 shadow-xs flex flex-col items-center">
              <div className="w-full flex items-center justify-between mb-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5A5143]">
                  Live Bowl Studio
                </span>
                <span className="text-xs font-mono text-[#4A7C59] bg-white/80 px-2.5 py-1 rounded-full border border-[#DCE5D8]">
                  {SIZE_META[size].label} · {selectedIngredients.length} items
                </span>
              </div>

              {/* Ceramic Bowl */}
              <motion.div
                animate={presetSparkle ? { scale: [1, 1.03, 1] } : { scale: 1 }}
                transition={{ duration: 0.45 }}
                className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full bg-gradient-to-b from-[#FFFFFF] via-[#FBF8F1] to-[#ECE4D4] p-3.5 shadow-[0_24px_45px_-15px_rgba(45,40,30,0.28),inset_0_2px_6px_rgba(255,255,255,0.9)] flex items-center justify-center"
              >
                {/* Inner Ceramic Rim & Shadow */}
                <div className="relative w-full h-full rounded-full bg-gradient-to-br from-[#F7F4EB] to-[#EAE2D2] shadow-[inset_0_8px_18px_rgba(68,58,42,0.12)] overflow-hidden flex items-center justify-center">
                  {selectedIngredients.length === 0 && (
                    <div className="text-center px-6">
                      <Leaf className="w-7 h-7 text-[#4A7C59]/45 mx-auto mb-1.5" />
                      <p className="text-xs text-[#6E675B]">
                        Tap ingredients on the left to drop them into your bowl
                      </p>
                    </div>
                  )}

                  {/* Visual Ingredient Photos Layered Inside Bowl */}
                  <AnimatePresence>
                    {bowlVisualIngredients.map((ing, idx) => {
                      const layerOrder =
                        ing.category === 'base'
                          ? 0
                          : ing.category === 'protein'
                          ? 1
                          : ing.category === 'veggie'
                          ? 2
                          : 3;
                      const coords = getBowlCoordinate(idx, layerOrder);
                      const circleSize =
                        ing.category === 'base'
                          ? 'w-20 h-20'
                          : ing.category === 'protein'
                          ? 'w-16 h-16'
                          : 'w-14 h-14';
                      return (
                        <motion.div
                          key={ing.id}
                          initial={{ scale: 0.35, opacity: 0, y: -32 }}
                          animate={{
                            scale: 1,
                            opacity: 1,
                            x: coords.x,
                            y: coords.y,
                            rotate: coords.rotate,
                          }}
                          exit={{ scale: 0.4, opacity: 0 }}
                          transition={{
                            type: 'spring',
                            stiffness: 230,
                            damping: 20,
                          }}
                          style={{ zIndex: layerOrder + 1 }}
                          title={ing.name}
                          className={`absolute ${circleSize} rounded-full overflow-hidden shadow-md`}
                        >
                          <SmartImage
                            slug={ing.slug}
                            alt={ing.name}
                            className="w-full h-full !rounded-full"
                            feathered
                          />
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>

                  {/* Translucent Dressing Swirl Overlay */}
                  <AnimatePresence>
                    {selectedDressing && (
                      <motion.svg
                        key={selectedDressing.id}
                        viewBox="0 0 200 200"
                        initial={{ opacity: 0, scale: 0.75, rotate: -35 }}
                        animate={{ opacity: 0.72, scale: 1, rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className="pointer-events-none absolute inset-0 w-full h-full z-20"
                      >
                        <path
                          d="M100,100 C115,82 135,96 128,118 C119,144 76,142 68,112 C58,74 108,52 142,78 C172,102 156,158 106,162 C52,166 36,102 72,62"
                          fill="none"
                          stroke={selectedDressing.swirlColor || '#8AB17D'}
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                      </motion.svg>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* Selected Pills Summary */}
              <div className="w-full mt-5 flex flex-wrap gap-1.5 justify-center">
                {selectedIngredients.map((ing) => (
                  <button
                    key={ing.id}
                    type="button"
                    onClick={() => toggleIngredient(ing)}
                    className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-[#D8E2D4] px-2.5 py-1 text-[11px] font-medium text-[#2A4232] hover:border-[#C67D4E]"
                  >
                    <span>{ing.name}</span>
                    <X className="w-3 h-3 text-[#7A8C7E]" />
                  </button>
                ))}
              </div>
            </div>

            {/* Saved Custom Favorites */}
            {favorites.length > 0 && (
              <div className="rounded-2xl bg-white border border-[#DFEAD9] p-5 shadow-xs">
                <h3 className="font-display text-lg font-semibold text-[#1D3124] mb-3">
                  Your Saved Favorite Bowls
                </h3>
                <div className="space-y-2.5">
                  {favorites.map((fav) => (
                    <div
                      key={fav.id}
                      className="rounded-xl bg-[#F7FAF5] border border-[#E4EDE1] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="block text-sm font-semibold text-[#1D3124] truncate">
                          {fav.name}
                        </span>
                        <span className="block text-[11px] text-[#5F7265] font-mono tabular-nums">
                          {fav.totalCalories} cal · {fav.totalProtein}g P · ${fav.totalPrice.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadFavorite(fav)}
                          className="rounded-lg bg-white border border-[#D4E0D0] px-2.5 py-1.5 text-xs font-semibold text-[#3B6647] hover:border-[#4A7C59]"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCustomSalad(fav.id);
                            setFavorites((prev) => prev.filter((x) => x.id !== fav.id));
                          }}
                          aria-label="Delete saved favorite"
                          className="p-1.5 rounded-lg text-[#8D9D91] hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Live Nutrition & Actions (3 cols) */}
          <div className="lg:col-span-3 space-y-5 lg:sticky lg:top-22">
            <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6 shadow-xs space-y-5">
              <div className="flex items-baseline justify-between border-b border-[#EDF3EA] pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4A7C59]">
                    Live Totals
                  </span>
                  <div className="font-mono text-3xl font-semibold text-[#1D3124] tabular-nums mt-0.5">
                    ${(totals.price * quantity).toFixed(2)}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[#647869] block">Energy</span>
                  <span className="font-mono text-lg font-semibold text-[#1D3124] tabular-nums">
                    {totals.calories} cal
                  </span>
                </div>
              </div>

              {/* Allergen Warning Banner */}
              {conflictingAllergens.length > 0 && (
                <div className="rounded-xl bg-[#FDF2EC] border border-[#EBC7B2] p-3 flex items-start gap-2 text-xs text-[#8E3F21]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Contains <strong>{conflictingAllergens.join(', ')}</strong> from your allergy
                    profile.
                  </span>
                </div>
              )}

              {/* Macro Progress Bars */}
              <div className="space-y-3">
                {[
                  { label: 'Protein', val: totals.protein, max: 55, color: 'bg-[#4A7C59]' },
                  { label: 'Carbs', val: totals.carbs, max: 60, color: 'bg-[#8AB17D]' },
                  { label: 'Healthy Fat', val: totals.fat, max: 40, color: 'bg-[#D69B66]' },
                  { label: 'Fiber', val: totals.fiber, max: 18, color: 'bg-[#6F9E68]' },
                ].map((m) => (
                  <div key={m.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#54685A] font-medium">{m.label}</span>
                      <span className="font-mono font-semibold text-[#1D3124] tabular-nums">
                        {m.val}g
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EDF3EA] overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${m.color}`}
                        animate={{ width: `${Math.min(100, (m.val / m.max) * 100)}%` }}
                        transition={{ duration: 0.4 }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Salad Score Meter */}
              <SaladScoreMeter score={saladScore} />

              {/* Quantity Stepper */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-[#4A5E50]">Quantity</span>
                <div className="inline-flex items-center rounded-xl border border-[#DCE5D8] bg-[#FAFBF9]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease bowl quantity"
                    className="p-2 text-[#3F5647]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 font-mono text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase bowl quantity"
                    className="p-2 text-[#3F5647]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Primary Magic CTA & Direct Cart CTA */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={startMagicSequence}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] via-[#5E9358] to-[#84B356] py-3.5 px-4 text-sm font-semibold text-white shadow-sm hover:shadow-md hover:opacity-95 transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Create My Magic Salad</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddBowlToCart()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE5D8] bg-[#F7FAF5] py-2.5 px-3 text-xs font-semibold text-[#1D3124] hover:border-[#4A7C59]"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#4A7C59]" />
                    <span>Quick Add</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveFavorite()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE5D8] bg-white py-2.5 px-3 text-xs font-semibold text-[#1D3124] hover:border-[#C67D4E]"
                  >
                    <Heart className="w-3.5 h-3.5 text-[#C67D4E]" />
                    <span>Save Fav</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Personalized Recommendations */}
        <div className="mt-10">
          <RecommendedSaladsStrip title="You might also like" limit={4} />
        </div>
      </div>

      {/* Full-Screen "Create My Magic Salad" Celebration Modal */}
      <AnimatePresence>
        {magicOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#1A3324]/88 backdrop-blur-md flex items-center justify-center p-4 overflow-hidden"
          >
            {/* Floating Botanical Sparkle Leaves */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {Array.from({ length: 14 }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={{
                    y: -30,
                    x: `${(i * 7.3) % 100}%`,
                    opacity: 0,
                    rotate: 0,
                  }}
                  animate={{
                    y: ['0vh', '100vh'],
                    opacity: [0, 0.75, 0],
                    rotate: [0, 180 + i * 25],
                  }}
                  transition={{
                    duration: 4.5 + (i % 4),
                    repeat: Infinity,
                    delay: i * 0.25,
                    ease: 'easeInOut',
                  }}
                  className="absolute top-0 text-[#A7D489]"
                >
                  <Leaf className="w-5 h-5" />
                </motion.div>
              ))}
            </div>

            {magicPhase === 'animating' ? (
              <div className="relative z-10 text-center max-w-md w-full">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                  className="w-40 h-40 mx-auto rounded-full border-4 border-[#A7D489]/40 bg-gradient-to-br from-[#FBF9F4] to-[#E6EFE2] p-4 shadow-2xl flex items-center justify-center mb-8"
                >
                  <div className="w-full h-full rounded-full bg-[#EEF5EA] flex items-center justify-center relative">
                    <Sparkles className="w-10 h-10 text-[#4A7C59]" />
                  </div>
                </motion.div>

                <AnimatePresence mode="wait">
                  <motion.p
                    key={magicMessageIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.35 }}
                    className="font-display text-2xl text-[#FBF9F4] font-medium"
                  >
                    {MAGIC_MESSAGES[magicMessageIndex]}
                  </motion.p>
                </AnimatePresence>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 max-w-lg w-full rounded-2xl bg-[#FBF9F4] border border-[#DCE7D8] p-7 sm:p-8 shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => setMagicOpen(false)}
                  aria-label="Close reveal"
                  className="absolute top-4 right-4 p-2 rounded-lg text-[#5C7062] hover:bg-[#ECF2EA]"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F2E5] px-3 py-1 text-xs font-semibold text-[#3B6647] mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-[#4A7C59]" />
                  <span>Your Salad Is Ready · Salad Score {saladScore}/100</span>
                </div>

                {/* User's Ceramic Bowl Preview inside Result Card */}
                <div className="my-3 flex justify-center">
                  <div className="relative w-36 h-36 rounded-full bg-gradient-to-b from-white to-[#ECE4D4] p-2 shadow-lg flex items-center justify-center">
                    <div className="relative w-full h-full rounded-full bg-[#F2ECE0] shadow-inner overflow-hidden flex items-center justify-center">
                      {bowlVisualIngredients.slice(0, 7).map((ing, idx) => {
                        const coords = getBowlCoordinate(idx, idx < 2 ? 0 : 1);
                        return (
                          <div
                            key={ing.id}
                            style={{
                              transform: `translate(${coords.x * 0.48}px, ${coords.y * 0.48}px) rotate(${coords.rotate}deg)`,
                            }}
                            className="absolute w-11 h-11 rounded-full overflow-hidden shadow-sm"
                          >
                            <SmartImage
                              slug={ing.slug}
                              alt={ing.name}
                              className="w-full h-full !rounded-full"
                              feathered
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <label className="block text-xs font-semibold text-[#4A5E50] mb-1">
                  Name Your Signature Creation
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full font-display text-2xl font-semibold text-[#1D3124] bg-white rounded-xl border border-[#D4E0D0] px-4 py-2.5 focus:outline-none focus:border-[#4A7C59]"
                />

                <div className="mt-5 grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: 'Calories', val: `${totals.calories}` },
                    { label: 'Protein', val: `${totals.protein}g` },
                    { label: 'Fiber', val: `${totals.fiber}g` },
                    { label: 'Price', val: `$${totals.price.toFixed(2)}` },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-xl bg-white border border-[#E3ECE0] py-2.5"
                    >
                      <span className="block text-[10px] uppercase tracking-wider text-[#647869]">
                        {s.label}
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#1D3124] tabular-nums">
                        {s.val}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-xs text-[#54685A] leading-relaxed">
                  <strong>{SIZE_META[size].label} bowl</strong> layered with{' '}
                  {selectedIngredients.map((i) => i.name).join(', ')}.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleAddBowlToCart(customName)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] py-3 px-4 text-sm font-semibold text-white shadow-sm hover:opacity-95"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveFavorite(customName)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4E0D0] bg-white py-3 px-4 text-sm font-semibold text-[#1D3124] hover:border-[#4A7C59]"
                  >
                    <Heart className="w-4 h-4 text-[#C67D4E]" />
                    <span>Save as Favorite</span>
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
