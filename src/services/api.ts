/**
 * FreshFit Salads — Single Data Access Layer (src/services/api.ts)
 *
 * ALL application data & authentication calls live in this single file so you can
 * seamlessly swap Supabase for your own custom Node.js / Express REST API later.
 *
 * Architecture:
 *  - When VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured in .env,
 *    queries talk directly to your free Supabase project (PostgreSQL + Auth).
 *  - When those environment variables are not set yet, every method gracefully
 *    falls back to rich local mock data persisted in localStorage so the entire UI works!
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  MOCK_SALADS,
  MOCK_INGREDIENTS,
  MOCK_PLANS,
  MOCK_COUPONS,
  MOCK_DEMO_CUSTOMER,
  MOCK_DEMO_ADMIN,
  MOCK_DEMO_MEMBERSHIP,
  MOCK_INITIAL_ORDERS,
  MOCK_INITIAL_CUSTOM_FAVS,
  MOCK_REVIEWS,
} from '@/src/data/mock';
import type {
  UserProfile,
  Salad,
  SaladRecommendation,
  Ingredient,
  IngredientPairing,
  CustomSalad,
  MembershipPlan,
  Membership,
  Order,
  OrderStatus,
  Coupon,
  Review,
  CartItem,
  Address,
} from '@/src/types';

// ---------------------------------------------------------------------------
// 1. SUPABASE CLIENT INITIALIZATION
// ---------------------------------------------------------------------------
const DEFAULT_SUPABASE_URL = 'https://yaftfhbwangbzaosyvat.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_OVpny0Z0LnYEYnUlL-IIlQ_oOOOLwg7';

function cleanEnvValue(value?: string): string {
  return (value || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function normalizeSupabaseUrl(raw?: string): string {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return DEFAULT_SUPABASE_URL;

  // Handle accidental bare project reference (e.g. "yaftfhbwangbzaosyvat")
  if (/^[a-z0-9]{15,30}$/i.test(cleaned)) {
    return `https://${cleaned}.supabase.co`;
  }

  const withProtocol = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const parsed = new URL(withProtocol);
    // Handle accidental Supabase Dashboard URL paste
    const dashboardMatch =
      parsed.hostname === 'supabase.com'
        ? parsed.pathname.match(/^\/dashboard\/project\/([a-z0-9-]+)/i)
        : null;
    if (dashboardMatch) {
      return `https://${dashboardMatch[1]}.supabase.co`;
    }
    // Always use only the clean origin so /rest/v1 or /auth/v1 is never duplicated
    return parsed.origin;
  } catch {
    return DEFAULT_SUPABASE_URL;
  }
}

const SUPABASE_URL = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const SUPABASE_ANON_KEY =
  cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY) || DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export const isLocalDemoId = (id?: string) =>
  !id || id.startsWith('demo-') || id.startsWith('usr_');

const isUuid = (id?: string | null): id is string =>
  Boolean(id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));

async function ensureSupabaseProfile(
  userId: string,
  fallback?: Partial<UserProfile>
): Promise<UserProfile | null> {
  if (!supabase || isLocalDemoId(userId)) return null;

  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (existing) {
    return mapProfileRow(existing);
  }

  const { data: authData } = await supabase.auth.getUser();
  const authUser = authData?.user;
  const email = fallback?.email || authUser?.email || '';
  if (!email) return null;

  const meta = authUser?.user_metadata || {};
  const payload = {
    id: userId,
    name:
      fallback?.name ||
      meta.name ||
      email.split('@')[0] ||
      'FreshFit Guest',
    email,
    role: 'customer',
    dietary_preferences: fallback?.dietaryPreferences || meta.dietary_preferences || [],
    allergies: fallback?.allergies || meta.allergies || [],
    calorie_goal: fallback?.calorieGoal || Number(meta.calorie_goal || 2000),
    updated_at: new Date().toISOString(),
  };

  const { data: created, error } = await supabase
    .from('profiles')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();

  if (!error && created) {
    return mapProfileRow(created);
  }
  return null;
}

// ---------------------------------------------------------------------------
// 2. LOCAL STORAGE FALLBACK STORE (used automatically when Supabase isn't set)
// ---------------------------------------------------------------------------
const STORE_KEYS = {
  SESSION_USER_ID: 'freshfit_mock_user_id_v2',
  USERS: 'freshfit_mock_users_v2',
  SALADS: 'freshfit_mock_salads_v2',
  INGREDIENTS: 'freshfit_mock_ingredients_v2',
  PLANS: 'freshfit_mock_plans_v2',
  MEMBERSHIPS: 'freshfit_mock_memberships_v2',
  ORDERS: 'freshfit_mock_orders_v2',
  CUSTOM_SALADS: 'freshfit_mock_custom_salads_v2',
  FAVORITES: 'freshfit_mock_favorites_v2',
  COUPONS: 'freshfit_mock_coupons_v2',
  REVIEWS: 'freshfit_mock_reviews_v2',
};

interface StoredUser extends UserProfile {
  password?: string;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function ensureMockSeeded() {
  if (!localStorage.getItem(STORE_KEYS.USERS)) {
    const users: StoredUser[] = [
      { ...MOCK_DEMO_CUSTOMER, password: 'FreshFit123!' },
      { ...MOCK_DEMO_ADMIN, password: 'AdminFit123!' },
    ];
    writeLocal(STORE_KEYS.USERS, users);
  }
  if (!localStorage.getItem(STORE_KEYS.SALADS)) {
    writeLocal(STORE_KEYS.SALADS, MOCK_SALADS);
  }
  if (!localStorage.getItem(STORE_KEYS.INGREDIENTS)) {
    writeLocal(STORE_KEYS.INGREDIENTS, MOCK_INGREDIENTS);
  }
  if (!localStorage.getItem(STORE_KEYS.PLANS)) {
    writeLocal(STORE_KEYS.PLANS, MOCK_PLANS);
  }
  if (!localStorage.getItem(STORE_KEYS.MEMBERSHIPS)) {
    writeLocal(STORE_KEYS.MEMBERSHIPS, [MOCK_DEMO_MEMBERSHIP]);
  }
  if (!localStorage.getItem(STORE_KEYS.ORDERS)) {
    writeLocal(STORE_KEYS.ORDERS, MOCK_INITIAL_ORDERS);
  }
  if (!localStorage.getItem(STORE_KEYS.CUSTOM_SALADS)) {
    writeLocal(STORE_KEYS.CUSTOM_SALADS, MOCK_INITIAL_CUSTOM_FAVS);
  }
  if (!localStorage.getItem(STORE_KEYS.FAVORITES)) {
    writeLocal(STORE_KEYS.FAVORITES, {
      [MOCK_DEMO_CUSTOMER.id]: ['sal-salmon-keto', 'sal-mediterranean'],
    });
  }
  if (!localStorage.getItem(STORE_KEYS.COUPONS)) {
    writeLocal(STORE_KEYS.COUPONS, MOCK_COUPONS);
  }
  if (!localStorage.getItem(STORE_KEYS.REVIEWS)) {
    writeLocal(STORE_KEYS.REVIEWS, MOCK_REVIEWS);
  }
}

ensureMockSeeded();

// ---------------------------------------------------------------------------
// 3. ROW MAPPERS (Snake_case PostgreSQL <-> CamelCase TypeScript)
// ---------------------------------------------------------------------------
function mapSaladRow(row: Record<string, any>): Salad {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageSlug: row.image_slug,
    pexelsQuery: row.pexels_query,
    price: Number(row.price),
    calories: Number(row.calories),
    protein: Number(row.protein),
    carbs: Number(row.carbs),
    fat: Number(row.fat),
    fiber: Number(row.fiber),
    dietTags: row.diet_tags || [],
    allergens: row.allergens || [],
    ingredients: row.ingredients || [],
    popularity: Number(row.popularity || 50),
    ratingAvg: Number(row.rating_avg || 4.8),
    isFeatured: Boolean(row.is_featured),
  };
}

function mapIngredientRow(row: Record<string, any>): Ingredient {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    pexelsQuery: row.pexels_query,
    category: row.category,
    price: Number(row.price),
    calories: Number(row.calories),
    protein: Number(row.protein),
    carbs: Number(row.carbs),
    fat: Number(row.fat),
    fiber: Number(row.fiber),
    allergens: row.allergens || [],
    dietTags: row.diet_tags || [],
    swirlColor: row.swirl_color || undefined,
  };
}

function mapPlanRow(row: Record<string, any>): MembershipPlan {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    tagline: row.tagline,
    monthlyPrice: Number(row.monthly_price),
    yearlyPrice: Number(row.yearly_price),
    discountPercent: Number(row.discount_percent),
    freeDelivery: Boolean(row.free_delivery),
    priorityDelivery: Boolean(row.priority_delivery),
    freeSaladsPerMonth: Number(row.free_salads_per_month),
    weeklyNutritionReport: Boolean(row.weekly_nutrition_report),
    personalizedMealPlan: Boolean(row.personalized_meal_plan),
    isPopular: Boolean(row.is_popular),
    features: row.features || [],
  };
}

function mapProfileRow(row: Record<string, any>): UserProfile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role === 'admin' ? 'admin' : 'customer',
    phone: row.phone || '',
    savedAddresses: row.saved_addresses || [],
    dietaryPreferences: row.dietary_preferences || [],
    allergies: row.allergies || [],
    calorieGoal: Number(row.calorie_goal || 2000),
  };
}

// ---------------------------------------------------------------------------
// 4. AUTHENTICATION & USER PROFILE
// Future Express mapping: POST /api/auth/login, POST /api/auth/signup, GET /api/me
// ---------------------------------------------------------------------------
export async function getCurrentSession(): Promise<{
  user: UserProfile | null;
  membership: Membership | null;
  favoriteSaladIds: string[];
}> {
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData.session?.user;
      if (authUser) {
        localStorage.removeItem(STORE_KEYS.SESSION_USER_ID);
        const ensured = await ensureSupabaseProfile(authUser.id, {
          email: authUser.email || '',
          name: authUser.user_metadata?.name,
          dietaryPreferences: authUser.user_metadata?.dietary_preferences,
          allergies: authUser.user_metadata?.allergies,
          calorieGoal: authUser.user_metadata?.calorie_goal,
        });

        const user: UserProfile = ensured || {
          id: authUser.id,
          name: authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Guest',
          email: authUser.email || '',
          role: 'customer',
          savedAddresses: [],
          dietaryPreferences: authUser.user_metadata?.dietary_preferences || [],
          allergies: authUser.user_metadata?.allergies || [],
          calorieGoal: Number(authUser.user_metadata?.calorie_goal || 2000),
        };

        const [membership, favoriteSaladIds] = await Promise.all([
          getMyMembership(user.id),
          getFavoriteSaladIds(user.id),
        ]);

        return { user, membership, favoriteSaladIds };
      }
    } catch {
      // Fall through to local demo session if present
    }
  }

  // Local demo session fallback via localStorage
  const activeId = localStorage.getItem(STORE_KEYS.SESSION_USER_ID);
  if (!activeId) return { user: null, membership: null, favoriteSaladIds: [] };

  const users = readLocal<StoredUser[]>(STORE_KEYS.USERS, []);
  const found = users.find((u) => u.id === activeId);
  if (!found) return { user: null, membership: null, favoriteSaladIds: [] };

  const { password: _, ...profile } = found;
  const [membership, favoriteSaladIds] = await Promise.all([
    getMyMembership(profile.id),
    getFavoriteSaladIds(profile.id),
  ]);

  return { user: profile, membership, favoriteSaladIds };
}

export async function signIn(email: string, password: string): Promise<UserProfile> {
  const cleanEmail = email.trim().toLowerCase();

  // Local offline demo accounts (Alex & Admin Jordan)
  const localUsers = readLocal<StoredUser[]>(STORE_KEYS.USERS, []);
  const localDemoMatch = localUsers.find(
    (u) => isLocalDemoId(u.id) && u.email.toLowerCase() === cleanEmail && u.password === password
  );

  if (supabase && !localDemoMatch) {
    localStorage.removeItem(STORE_KEYS.SESSION_USER_ID);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) {
      throw new Error(error.message || 'Invalid email or password.');
    }
    if (!data.user) {
      throw new Error('Sign in failed.');
    }

    const ensured = await ensureSupabaseProfile(data.user.id, {
      email: cleanEmail,
      name: data.user.user_metadata?.full_name || data.user.user_metadata?.name,
      dietaryPreferences: data.user.user_metadata?.dietary_preferences,
      allergies: data.user.user_metadata?.allergies,
      calorieGoal: data.user.user_metadata?.calorie_goal,
    });

    return (
      ensured || {
        id: data.user.id,
        name: data.user.user_metadata?.full_name || data.user.user_metadata?.name || cleanEmail.split('@')[0],
        email: cleanEmail,
        role: 'customer',
        savedAddresses: [],
        dietaryPreferences: data.user.user_metadata?.dietary_preferences || [],
        allergies: data.user.user_metadata?.allergies || [],
        calorieGoal: Number(data.user.user_metadata?.calorie_goal || 2000),
      }
    );
  }

  if (!localDemoMatch) {
    throw new Error('Invalid email or password.');
  }
  if (supabase) {
    await supabase.auth.signOut();
  }
  localStorage.setItem(STORE_KEYS.SESSION_USER_ID, localDemoMatch.id);
  const { password: _, ...profile } = localDemoMatch;
  return profile;
}

export async function signUp(payload: {
  name: string;
  email: string;
  password: string;
  dietaryPreferences?: string[];
  allergies?: string[];
  calorieGoal?: number;
}): Promise<{ user: UserProfile; needsEmailConfirmation: boolean }> {
  const cleanEmail = payload.email.trim().toLowerCase();

  if (supabase) {
    localStorage.removeItem(STORE_KEYS.SESSION_USER_ID);
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: payload.password,
      options: {
        data: {
          name: payload.name.trim(),
          full_name: payload.name.trim(),
          dietary_preferences: payload.dietaryPreferences || [],
          allergies: payload.allergies || [],
          calorie_goal: payload.calorieGoal || 2000,
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Unable to create account.');

    // Supabase sets data.session === null when "Confirm email" is turned on in Auth settings
    if (!data.session) {
      return {
        needsEmailConfirmation: true,
        user: {
          id: data.user.id,
          name: payload.name.trim(),
          email: cleanEmail,
          role: 'customer',
          savedAddresses: [],
          dietaryPreferences: payload.dietaryPreferences || [],
          allergies: payload.allergies || [],
          calorieGoal: payload.calorieGoal || 2000,
        },
      };
    }

    const ensured = await ensureSupabaseProfile(data.user.id, {
      name: payload.name.trim(),
      email: cleanEmail,
      dietaryPreferences: payload.dietaryPreferences || [],
      allergies: payload.allergies || [],
      calorieGoal: payload.calorieGoal || 2000,
    });

    return {
      needsEmailConfirmation: false,
      user: ensured || {
        id: data.user.id,
        name: payload.name.trim(),
        email: cleanEmail,
        role: 'customer',
        savedAddresses: [],
        dietaryPreferences: payload.dietaryPreferences || [],
        allergies: payload.allergies || [],
        calorieGoal: payload.calorieGoal || 2000,
      },
    };
  }

  // Mock signup fallback when Supabase isn't configured
  const users = readLocal<StoredUser[]>(STORE_KEYS.USERS, []);
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error('An account with this email already exists.');
  }

  const newUser: StoredUser = {
    id: `usr_${Date.now()}`,
    name: payload.name.trim(),
    email: cleanEmail,
    password: payload.password,
    role: 'customer',
    phone: '',
    savedAddresses: [],
    dietaryPreferences: payload.dietaryPreferences || [],
    allergies: payload.allergies || [],
    calorieGoal: payload.calorieGoal || 2000,
  };

  writeLocal(STORE_KEYS.USERS, [...users, newUser]);
  localStorage.setItem(STORE_KEYS.SESSION_USER_ID, newUser.id);
  const { password: _, ...profile } = newUser;
  return { user: profile, needsEmailConfirmation: false };
}

export async function signOut(): Promise<void> {
  if (supabase) {
    await supabase.auth.signOut();
  }
  localStorage.removeItem(STORE_KEYS.SESSION_USER_ID);
}

export async function updateProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, 'name' | 'phone' | 'dietaryPreferences' | 'allergies' | 'calorieGoal' | 'savedAddresses'>>
): Promise<UserProfile> {
  if (supabase && !isLocalDemoId(userId)) {
    await ensureSupabaseProfile(userId, updates);
    const dbPatch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) dbPatch.name = updates.name;
    if (updates.phone !== undefined) dbPatch.phone = updates.phone;
    if (updates.dietaryPreferences !== undefined) dbPatch.dietary_preferences = updates.dietaryPreferences;
    if (updates.allergies !== undefined) dbPatch.allergies = updates.allergies;
    if (updates.calorieGoal !== undefined) dbPatch.calorie_goal = updates.calorieGoal;
    if (updates.savedAddresses !== undefined) dbPatch.saved_addresses = updates.savedAddresses;

    const { data, error } = await supabase
      .from('profiles')
      .update(dbPatch)
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Could not save profile to Supabase: ${error.message}`);
    }

    // Also sync display name and metadata into Supabase Authentication > Users (auth.users)
    const authMetaPatch: Record<string, any> = {};
    if (updates.name !== undefined) {
      authMetaPatch.name = updates.name.trim();
      authMetaPatch.full_name = updates.name.trim();
    }
    if (updates.phone !== undefined) authMetaPatch.phone = updates.phone;
    if (updates.dietaryPreferences !== undefined) authMetaPatch.dietary_preferences = updates.dietaryPreferences;
    if (updates.allergies !== undefined) authMetaPatch.allergies = updates.allergies;
    if (updates.calorieGoal !== undefined) authMetaPatch.calorie_goal = updates.calorieGoal;

    if (Object.keys(authMetaPatch).length > 0) {
      await supabase.auth.updateUser({ data: authMetaPatch }).catch(() => undefined);
    }

    if (data) return mapProfileRow(data);
  }

  const users = readLocal<StoredUser[]>(STORE_KEYS.USERS, []);
  let updated: StoredUser | null = null;
  const next = users.map((u) => {
    if (u.id !== userId) return u;
    updated = { ...u, ...updates };
    return updated;
  });
  if (!updated) throw new Error('Profile not found.');
  writeLocal(STORE_KEYS.USERS, next);
  const { password: _, ...profile } = updated as StoredUser;
  return profile;
}

// ---------------------------------------------------------------------------
// 5. CATALOG: SALADS, INGREDIENTS & REVIEWS
// Future Express mapping: GET /api/salads, GET /api/ingredients
// ---------------------------------------------------------------------------
export interface SaladFilters {
  diet?: string;
  maxCalories?: number;
  search?: string;
  sort?: 'popularity' | 'price-asc' | 'price-desc' | 'calories-asc';
  featuredOnly?: boolean;
}

export async function getSalads(filters: SaladFilters = {}): Promise<Salad[]> {
  let list: Salad[];

  if (supabase) {
    const { data, error } = await supabase.from('salads').select('*').eq('is_available', true);
    if (!error && data && data.length > 0) {
      list = data.map(mapSaladRow);
    } else {
      list = readLocal<Salad[]>(STORE_KEYS.SALADS, MOCK_SALADS);
    }
  } else {
    list = readLocal<Salad[]>(STORE_KEYS.SALADS, MOCK_SALADS);
  }

  if (filters.featuredOnly) {
    list = list.filter((s) => s.isFeatured);
  }
  if (filters.diet && filters.diet !== 'All') {
    list = list.filter((s) => s.dietTags.includes(filters.diet!));
  }
  if (filters.maxCalories && filters.maxCalories > 0) {
    list = list.filter((s) => s.calories <= filters.maxCalories!);
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.ingredients.some((i) => i.toLowerCase().includes(q)) ||
        s.dietTags.some((t) => t.toLowerCase().includes(q))
    );
  }

  switch (filters.sort) {
    case 'price-asc':
      list = [...list].sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      list = [...list].sort((a, b) => b.price - a.price);
      break;
    case 'calories-asc':
      list = [...list].sort((a, b) => a.calories - b.calories);
      break;
    default:
      list = [...list].sort((a, b) => b.popularity - a.popularity);
  }

  return list;
}

export async function getSaladBySlugOrId(idOrSlug: string): Promise<Salad | null> {
  const all = await getSalads();
  return all.find((s) => s.id === idOrSlug || s.slug === idOrSlug) || null;
}

export async function getIngredients(): Promise<Ingredient[]> {
  if (supabase) {
    const { data, error } = await supabase.from('ingredients').select('*').eq('is_available', true);
    if (!error && data && data.length > 0) {
      return data.map(mapIngredientRow);
    }
  }
  return readLocal<Ingredient[]>(STORE_KEYS.INGREDIENTS, MOCK_INGREDIENTS);
}

export async function getReviews(saladId: string): Promise<Review[]> {
  const all = readLocal<Review[]>(STORE_KEYS.REVIEWS, MOCK_REVIEWS);
  return all
    .filter((r) => r.saladId === saladId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function addReview(
  saladId: string,
  userName: string,
  rating: number,
  comment: string
): Promise<Review> {
  const all = readLocal<Review[]>(STORE_KEYS.REVIEWS, MOCK_REVIEWS);
  const newReview: Review = {
    id: `rev_${Date.now()}`,
    saladId,
    userName: userName.trim() || 'FreshFit Guest',
    rating: Math.max(1, Math.min(5, rating)),
    comment: comment.trim(),
    createdAt: new Date().toISOString(),
  };
  writeLocal(STORE_KEYS.REVIEWS, [newReview, ...all]);
  return newReview;
}

// ---------------------------------------------------------------------------
// 6. RECOMMENDATION ENGINE (Salads + Complementary Builder Pairings)
// Future Express mapping: POST /api/recommendations
// ---------------------------------------------------------------------------
export async function getRecommendedSalads(params: {
  userId?: string;
  dietaryPreferences?: string[];
  allergies?: string[];
  cartSaladIds?: string[];
  limit?: number;
}): Promise<SaladRecommendation[]> {
  const { userId, dietaryPreferences = [], allergies = [], cartSaladIds = [], limit = 4 } = params;
  const allSalads = await getSalads();
  const orders = userId ? await getOrders(userId) : [];

  const pastSaladIds = new Set<string>();
  const pastDietSignals: Record<string, number> = {};

  for (const ord of orders) {
    for (const item of ord.items) {
      if (item.saladId) {
        pastSaladIds.add(item.saladId);
        const match = allSalads.find((s) => s.id === item.saladId);
        match?.dietTags.forEach((tag) => {
          pastDietSignals[tag] = (pastDietSignals[tag] || 0) + 1;
        });
      }
    }
  }

  for (const cid of cartSaladIds) {
    const match = allSalads.find((s) => s.id === cid);
    match?.dietTags.forEach((tag) => {
      pastDietSignals[tag] = (pastDietSignals[tag] || 0) + 2;
    });
  }

  const lowerAllergies = allergies.map((a) => a.toLowerCase());

  const scored: SaladRecommendation[] = allSalads
    .filter((s) => !cartSaladIds.includes(s.id))
    .map((salad) => {
      // Exclude salads containing user's declared allergens
      const hasAllergen = salad.allergens.some((a) => lowerAllergies.includes(a.toLowerCase()));
      if (hasAllergen) {
        return { salad, score: -100, reason: '' };
      }

      let score = salad.popularity * 0.25;
      const reasons: string[] = [];

      const matchedPrefs = salad.dietTags.filter((t) => dietaryPreferences.includes(t));
      if (matchedPrefs.length > 0) {
        score += matchedPrefs.length * 24;
        reasons.push(`Matches your ${matchedPrefs[0]} preference`);
      }

      const matchedSignals = salad.dietTags.filter((t) => (pastDietSignals[t] || 0) > 0);
      if (matchedSignals.length > 0 && reasons.length === 0) {
        score += matchedSignals.length * 16;
        reasons.push(
          cartSaladIds.length > 0
            ? `Pairs well with your ${matchedSignals[0]} bowl`
            : `Inspired by your recent ${matchedSignals[0]} orders`
        );
      }

      if (pastSaladIds.has(salad.id)) {
        score += 8;
        if (reasons.length === 0) reasons.push('Past favorite reorder');
      }

      if (reasons.length === 0) {
        reasons.push(
          salad.dietTags[0] ? `Popular ${salad.dietTags[0]} pick` : 'Chef seasonal favorite'
        );
      }

      return { salad, score, reason: reasons[0] };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored;
}

export async function getComplementaryPairings(params: {
  selectedIngredientIds: string[];
  goal?: string;
  allergies?: string[];
}): Promise<IngredientPairing[]> {
  const all = await getIngredients();
  const selected = all.filter((i) => params.selectedIngredientIds.includes(i.id));
  const selectedCats = new Set(selected.map((i) => i.category));
  const lowerAllergies = (params.allergies || []).map((a) => a.toLowerCase());

  const candidates = all.filter(
    (ing) =>
      !params.selectedIngredientIds.includes(ing.id) &&
      !ing.allergens.some((a) => lowerAllergies.includes(a.toLowerCase())) &&
      (params.goal !== 'Vegan' || ing.dietTags.includes('Vegan')) &&
      (params.goal !== 'Keto' || ing.dietTags.includes('Keto'))
  );

  const pairings: IngredientPairing[] = [];

  // Suggest missing complementary categories first
  if (!selectedCats.has('protein')) {
    const prot =
      candidates.find((i) => i.category === 'protein' && i.dietTags.includes('High-Protein')) ||
      candidates.find((i) => i.category === 'protein');
    if (prot) pairings.push({ ingredient: prot, reason: `Adds ${prot.protein}g clean protein` });
  }

  if (!selected.some((i) => i.slug === 'ripe-avocado')) {
    const avo = candidates.find((i) => i.slug === 'ripe-avocado');
    if (avo) pairings.push({ ingredient: avo, reason: 'Creamy healthy fats & 5g fiber' });
  }

  if (!selectedCats.has('topping')) {
    const crunch =
      candidates.find((i) => i.slug === 'pumpkin-seeds') ||
      candidates.find((i) => i.slug === 'organic-hemp-hearts') ||
      candidates.find((i) => i.category === 'topping');
    if (crunch) pairings.push({ ingredient: crunch, reason: 'Adds plant omega crunch' });
  }

  if (!selectedCats.has('dressing')) {
    const drs = candidates.find((i) => i.category === 'dressing');
    if (drs) pairings.push({ ingredient: drs, reason: 'Brightens fresh greens' });
  }

  // Fill up to 3 pairings with antioxidant veggies
  for (const veg of candidates.filter((i) => i.category === 'veggie')) {
    if (pairings.length >= 3) break;
    if (!pairings.some((p) => p.ingredient.id === veg.id)) {
      pairings.push({ ingredient: veg, reason: 'Crisp fiber & micronutrient boost' });
    }
  }

  return pairings.slice(0, 3);
}

// ---------------------------------------------------------------------------
// 7. FAVORITES & CUSTOM SALADS
// Future Express mapping: GET/POST/DELETE /api/custom-salads, /api/favorites
// ---------------------------------------------------------------------------
export async function getFavoriteSaladIds(userId: string): Promise<string[]> {
  if (supabase && !isLocalDemoId(userId)) {
    const { data, error } = await supabase
      .from('favorites')
      .select('salad_id')
      .eq('user_id', userId)
      .not('salad_id', 'is', null);
    if (!error && data) {
      return data.map((r) => r.salad_id).filter(Boolean);
    }
    return [];
  }
  const map = readLocal<Record<string, string[]>>(STORE_KEYS.FAVORITES, {});
  return map[userId] || [];
}

export async function toggleFavoriteSalad(userId: string, saladId: string): Promise<string[]> {
  if (supabase && !isLocalDemoId(userId)) {
    if (!isUuid(saladId)) {
      throw new Error('Please reload the menu from Supabase before favoriting.');
    }
    await ensureSupabaseProfile(userId);
    const { data: existing, error: fetchErr } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', userId)
      .eq('salad_id', saladId)
      .maybeSingle();

    if (fetchErr) {
      throw new Error(`Could not update favorite: ${fetchErr.message}`);
    }

    if (existing) {
      const { error: delErr } = await supabase.from('favorites').delete().eq('id', existing.id);
      if (delErr) throw new Error(`Could not remove favorite: ${delErr.message}`);
    } else {
      const { error: insErr } = await supabase
        .from('favorites')
        .insert({ user_id: userId, salad_id: saladId });
      if (insErr) throw new Error(`Could not save favorite: ${insErr.message}`);
    }
    return getFavoriteSaladIds(userId);
  }

  const map = readLocal<Record<string, string[]>>(STORE_KEYS.FAVORITES, {});
  const current = map[userId] || [];
  const next = current.includes(saladId)
    ? current.filter((id) => id !== saladId)
    : [...current, saladId];
  writeLocal(STORE_KEYS.FAVORITES, { ...map, [userId]: next });
  return next;
}

export async function getFavoriteCustomSalads(userId: string): Promise<CustomSalad[]> {
  if (supabase && !isLocalDemoId(userId)) {
    const { data, error } = await supabase
      .from('custom_salads')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map((r) => ({
        id: r.id,
        userId: r.user_id,
        name: r.name,
        size: r.size,
        ingredientIds: r.ingredient_ids || [],
        ingredientNames: r.ingredient_names || [],
        totalPrice: Number(r.total_price),
        totalCalories: Number(r.total_calories),
        totalProtein: Number(r.total_protein),
        totalCarbs: Number(r.total_carbs),
        totalFat: Number(r.total_fat),
        totalFiber: Number(r.total_fiber),
        allergens: r.allergens || [],
        saladScore: Number(r.salad_score || 88),
        notes: r.notes || '',
        createdAt: r.created_at,
      }));
    }
    return [];
  }
  const all = readLocal<CustomSalad[]>(STORE_KEYS.CUSTOM_SALADS, MOCK_INITIAL_CUSTOM_FAVS);
  return all.filter((c) => c.userId === userId);
}

export async function saveCustomSalad(
  payload: Omit<CustomSalad, 'id' | 'createdAt'>
): Promise<CustomSalad> {
  if (supabase && payload.userId && !isLocalDemoId(payload.userId)) {
    await ensureSupabaseProfile(payload.userId);
    const { data, error } = await supabase
      .from('custom_salads')
      .insert({
        user_id: payload.userId,
        name: payload.name,
        size: payload.size,
        ingredient_ids: payload.ingredientIds.filter(isUuid),
        ingredient_names: payload.ingredientNames,
        total_price: payload.totalPrice,
        total_calories: payload.totalCalories,
        total_protein: payload.totalProtein,
        total_carbs: payload.totalCarbs,
        total_fat: payload.totalFat,
        total_fiber: payload.totalFiber,
        allergens: payload.allergens,
        salad_score: payload.saladScore,
        notes: payload.notes,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Could not save custom bowl: ${error?.message || 'Unknown error'}`);
    }
    return {
      ...payload,
      id: data.id,
      createdAt: data.created_at,
    };
  }

  const all = readLocal<CustomSalad[]>(STORE_KEYS.CUSTOM_SALADS, MOCK_INITIAL_CUSTOM_FAVS);
  const created: CustomSalad = {
    ...payload,
    id: `cs_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  writeLocal(STORE_KEYS.CUSTOM_SALADS, [created, ...all]);
  return created;
}

export async function deleteCustomSalad(id: string): Promise<void> {
  if (supabase && isUuid(id)) {
    const { error } = await supabase.from('custom_salads').delete().eq('id', id);
    if (error) throw new Error(`Could not delete custom bowl: ${error.message}`);
    return;
  }
  const all = readLocal<CustomSalad[]>(STORE_KEYS.CUSTOM_SALADS, MOCK_INITIAL_CUSTOM_FAVS);
  writeLocal(
    STORE_KEYS.CUSTOM_SALADS,
    all.filter((c) => c.id !== id)
  );
}

// ---------------------------------------------------------------------------
// 8. MEMBERSHIP PLANS & SUBSCRIPTIONS (Demo mode — zero real payments)
// Future Express mapping: GET /api/plans, POST /api/memberships/subscribe
// ---------------------------------------------------------------------------
export async function getMembershipPlans(): Promise<MembershipPlan[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('membership_plans')
      .select('*')
      .order('monthly_price', { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map(mapPlanRow);
    }
  }
  return readLocal<MembershipPlan[]>(STORE_KEYS.PLANS, MOCK_PLANS);
}

export async function getMyMembership(userId: string): Promise<Membership | null> {
  const plans = await getMembershipPlans();

  if (supabase && !isLocalDemoId(userId)) {
    const { data, error } = await supabase
      .from('memberships')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (!error && data) {
      const plan = plans.find((p) => p.id === data.plan_id) || plans[1];
      return {
        id: data.id,
        userId: data.user_id,
        planId: data.plan_id,
        plan,
        billingCycle: data.billing_cycle,
        status: data.status,
        freeSaladsRemaining: Number(data.free_salads_remaining),
        totalSaved: Number(data.total_saved),
        renewalDate: data.renewal_date,
      };
    }
    return null;
  }

  const all = readLocal<Membership[]>(STORE_KEYS.MEMBERSHIPS, [MOCK_DEMO_MEMBERSHIP]);
  const found = all.find((m) => m.userId === userId);
  if (!found) return null;
  const freshPlan = plans.find((p) => p.id === found.planId) || found.plan;
  return { ...found, plan: freshPlan };
}

export async function subscribeMembership(
  userId: string,
  planId: string,
  billingCycle: 'monthly' | 'yearly'
): Promise<Membership> {
  const plans = await getMembershipPlans();
  const plan = plans.find((p) => p.id === planId);
  if (!plan) throw new Error('Selected membership plan was not found.');

  const renewalDate = new Date(
    Date.now() + (billingCycle === 'yearly' ? 365 : 30) * 24 * 60 * 60 * 1000
  ).toISOString();

  if (supabase && !isLocalDemoId(userId)) {
    await ensureSupabaseProfile(userId);
    const { data, error } = await supabase
      .from('memberships')
      .upsert(
        {
          user_id: userId,
          plan_id: plan.id,
          billing_cycle: billingCycle,
          status: 'active',
          free_salads_remaining: plan.freeSaladsPerMonth,
          renewal_date: renewalDate,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Could not activate membership: ${error?.message || 'Unknown error'}`);
    }

    return {
      id: data.id,
      userId,
      planId: plan.id,
      plan,
      billingCycle,
      status: 'active',
      freeSaladsRemaining: plan.freeSaladsPerMonth,
      totalSaved: Number(data.total_saved || 0),
      renewalDate,
    };
  }

  const all = readLocal<Membership[]>(STORE_KEYS.MEMBERSHIPS, [MOCK_DEMO_MEMBERSHIP]);
  const existing = all.find((m) => m.userId === userId);
  const nextMem: Membership = {
    id: existing?.id || `mem_${Date.now()}`,
    userId,
    planId: plan.id,
    plan,
    billingCycle,
    status: 'active',
    freeSaladsRemaining: plan.freeSaladsPerMonth,
    totalSaved: existing?.totalSaved || 0,
    renewalDate,
  };
  const nextAll = existing
    ? all.map((m) => (m.userId === userId ? nextMem : m))
    : [...all, nextMem];
  writeLocal(STORE_KEYS.MEMBERSHIPS, nextAll);
  return nextMem;
}

export async function updateMembershipStatus(
  userId: string,
  status: 'active' | 'paused' | 'cancelled'
): Promise<Membership | null> {
  if (supabase && !isLocalDemoId(userId)) {
    const { error } = await supabase
      .from('memberships')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('user_id', userId);
    if (error) {
      throw new Error(`Could not update membership status: ${error.message}`);
    }
    return getMyMembership(userId);
  }

  const all = readLocal<Membership[]>(STORE_KEYS.MEMBERSHIPS, [MOCK_DEMO_MEMBERSHIP]);
  const nextAll = all.map((m) => (m.userId === userId ? { ...m, status } : m));
  writeLocal(STORE_KEYS.MEMBERSHIPS, nextAll);
  return getMyMembership(userId);
}

// ---------------------------------------------------------------------------
// 9. COUPONS & ORDERS
// Future Express mapping: POST /api/coupons/validate, GET/POST /api/orders
// ---------------------------------------------------------------------------
export async function getCoupons(): Promise<Coupon[]> {
  if (supabase) {
    const { data, error } = await supabase.from('coupons').select('*');
    if (!error && data && data.length > 0) {
      return data.map((c) => ({
        id: c.id,
        code: c.code,
        description: c.description,
        discountType: c.discount_type,
        discountValue: Number(c.discount_value),
        minOrderAmount: Number(c.min_order_amount),
        isActive: Boolean(c.is_active),
      }));
    }
  }
  return readLocal<Coupon[]>(STORE_KEYS.COUPONS, MOCK_COUPONS);
}

export async function validateCoupon(
  code: string,
  subtotal: number
): Promise<{ coupon: Coupon; discountAmount: number }> {
  const coupons = await getCoupons();
  const clean = code.trim().toUpperCase();
  const found = coupons.find((c) => c.code.toUpperCase() === clean && c.isActive);
  if (!found) {
    throw new Error('Coupon code not recognized or expired.');
  }
  if (subtotal < found.minOrderAmount) {
    throw new Error(`Minimum order of $${found.minOrderAmount.toFixed(2)} required for ${found.code}.`);
  }
  const discountAmount =
    found.discountType === 'percent'
      ? Number(((subtotal * found.discountValue) / 100).toFixed(2))
      : Math.min(subtotal, found.discountValue);

  return { coupon: found, discountAmount };
}

function mapOrderRow(o: Record<string, any>): Order {
  return {
    id: o.id,
    userId: o.user_id,
    orderNumber: o.order_number,
    items: (o.order_items || []).map((oi: any) => ({
      id: oi.id,
      itemType: oi.item_type,
      saladId: oi.salad_id || undefined,
      customSaladId: oi.custom_salad_id || undefined,
      name: oi.name,
      imageSlug: oi.image_slug,
      pexelsQuery: `${oi.name} healthy salad`,
      unitPrice: Number(oi.unit_price),
      calories: Number(oi.calories),
      protein: Number(oi.protein),
      carbs: 0,
      fat: 0,
      quantity: Number(oi.quantity),
      notes: oi.notes || undefined,
    })),
    subtotal: Number(o.subtotal),
    memberDiscount: Number(o.member_discount),
    couponCode: o.coupon_code || undefined,
    couponDiscount: Number(o.coupon_discount),
    deliveryFee: Number(o.delivery_fee),
    totalAmount: Number(o.total_amount),
    deliveryAddress: o.delivery_address,
    deliveryTimeSlot: o.delivery_time_slot,
    status: o.status,
    createdAt: o.created_at,
  };
}

export async function getOrders(userId: string): Promise<Order[]> {
  if (supabase && !isLocalDemoId(userId)) {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase getOrders error:', error.message);
      return [];
    }
    return (data || []).map(mapOrderRow);
  }

  const all = readLocal<Order[]>(STORE_KEYS.ORDERS, MOCK_INITIAL_ORDERS);
  return all
    .filter((o) => o.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function placeOrder(payload: {
  userId: string;
  items: CartItem[];
  subtotal: number;
  memberDiscount: number;
  couponCode?: string;
  couponDiscount: number;
  deliveryFee: number;
  totalAmount: number;
  deliveryAddress: Address;
  deliveryTimeSlot: string;
}): Promise<Order> {
  const orderNumber = `FF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  if (supabase && !isLocalDemoId(payload.userId)) {
    await ensureSupabaseProfile(payload.userId);

    const { data: orderRow, error } = await supabase
      .from('orders')
      .insert({
        user_id: payload.userId,
        order_number: orderNumber,
        subtotal: payload.subtotal,
        member_discount: payload.memberDiscount,
        coupon_code: payload.couponCode || null,
        coupon_discount: payload.couponDiscount,
        delivery_fee: payload.deliveryFee,
        total_amount: payload.totalAmount,
        delivery_address: payload.deliveryAddress,
        delivery_time_slot: payload.deliveryTimeSlot,
        status: 'Placed',
      })
      .select()
      .single();

    if (error || !orderRow) {
      throw new Error(`Could not save order to Supabase: ${error?.message || 'Unknown error'}`);
    }

    const rows = payload.items.map((i) => ({
      order_id: orderRow.id,
      item_type: i.itemType,
      salad_id: isUuid(i.saladId) ? i.saladId : null,
      custom_salad_id: isUuid(i.customSaladId) ? i.customSaladId : null,
      name: i.name,
      image_slug: i.imageSlug,
      unit_price: i.unitPrice,
      calories: i.calories,
      protein: i.protein,
      quantity: i.quantity,
      notes: i.notes || '',
    }));

    const { error: itemsError } = await supabase.from('order_items').insert(rows);
    if (itemsError) {
      throw new Error(`Order created, but items failed to save: ${itemsError.message}`);
    }

    return {
      ...payload,
      id: orderRow.id,
      orderNumber,
      status: 'Placed',
      createdAt: orderRow.created_at,
    };
  }

  const all = readLocal<Order[]>(STORE_KEYS.ORDERS, MOCK_INITIAL_ORDERS);
  const created: Order = {
    ...payload,
    id: `ord_${Date.now()}`,
    orderNumber,
    status: 'Placed',
    createdAt: new Date().toISOString(),
  };
  writeLocal(STORE_KEYS.ORDERS, [created, ...all]);
  return created;
}

export async function cancelOrder(orderId: string): Promise<void> {
  await updateOrderStatus(orderId, 'Cancelled');
}

// ---------------------------------------------------------------------------
// 10. ADMIN CRUD OPERATIONS
// Future Express mapping: /api/admin/*
// ---------------------------------------------------------------------------
export async function getAllOrders(): Promise<Order[]> {
  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user) {
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });
      if (!error && data) {
        return data.map(mapOrderRow);
      }
    }
  }
  const all = readLocal<Order[]>(STORE_KEYS.ORDERS, MOCK_INITIAL_ORDERS);
  return [...all].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  if (supabase && isUuid(orderId)) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (error) {
      throw new Error(`Could not update order status: ${error.message}`);
    }
    return;
  }
  const all = readLocal<Order[]>(STORE_KEYS.ORDERS, MOCK_INITIAL_ORDERS);
  writeLocal(
    STORE_KEYS.ORDERS,
    all.map((o) => (o.id === orderId ? { ...o, status } : o))
  );
}

export async function saveSalad(salad: Partial<Salad> & { name: string }): Promise<Salad> {
  const slug =
    salad.slug ||
    salad.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const record: Salad = {
    id: salad.id || `sal_${Date.now()}`,
    name: salad.name,
    slug,
    description: salad.description || 'Freshly prepared daily organic salad bowl.',
    imageSlug: salad.imageSlug || 'botanical-harvest',
    pexelsQuery: salad.pexelsQuery || `${salad.name} fresh salad bowl`,
    price: Number(salad.price ?? 13.95),
    calories: Number(salad.calories ?? 420),
    protein: Number(salad.protein ?? 28),
    carbs: Number(salad.carbs ?? 24),
    fat: Number(salad.fat ?? 18),
    fiber: Number(salad.fiber ?? 7),
    dietTags: salad.dietTags || ['Gluten-Free'],
    allergens: salad.allergens || [],
    ingredients: salad.ingredients || ['Baby Spinach', 'Ripe Avocado'],
    popularity: salad.popularity ?? 85,
    ratingAvg: salad.ratingAvg ?? 4.8,
    isFeatured: Boolean(salad.isFeatured),
  };

  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user) {
      const { data, error } = await supabase
        .from('salads')
        .upsert(
          {
            name: record.name,
            slug: record.slug,
            description: record.description,
            image_slug: record.imageSlug,
            pexels_query: record.pexelsQuery,
            price: record.price,
            calories: record.calories,
            protein: record.protein,
            carbs: record.carbs,
            fat: record.fat,
            fiber: record.fiber,
            diet_tags: record.dietTags,
            allergens: record.allergens,
            ingredients: record.ingredients,
            popularity: record.popularity,
            rating_avg: record.ratingAvg,
            is_featured: record.isFeatured,
          },
          { onConflict: 'slug' }
        )
        .select()
        .single();
      if (!error && data) return mapSaladRow(data);
    }
  }

  const list = readLocal<Salad[]>(STORE_KEYS.SALADS, MOCK_SALADS);
  const exists = list.some((s) => s.id === record.id);
  const next = exists ? list.map((s) => (s.id === record.id ? record : s)) : [record, ...list];
  writeLocal(STORE_KEYS.SALADS, next);
  return record;
}

export async function deleteSalad(id: string): Promise<void> {
  if (supabase && isUuid(id)) {
    const { error } = await supabase.from('salads').delete().eq('id', id);
    if (!error) return;
  }
  const list = readLocal<Salad[]>(STORE_KEYS.SALADS, MOCK_SALADS);
  writeLocal(
    STORE_KEYS.SALADS,
    list.filter((s) => s.id !== id)
  );
}

export async function saveIngredient(ing: Partial<Ingredient> & { name: string }): Promise<Ingredient> {
  const slug =
    ing.slug ||
    ing.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const record: Ingredient = {
    id: ing.id || `ing_${Date.now()}`,
    name: ing.name,
    slug,
    pexelsQuery: ing.pexelsQuery || `${ing.name} fresh ingredient`,
    category: ing.category || 'veggie',
    price: Number(ing.price ?? 1.5),
    calories: Number(ing.calories ?? 45),
    protein: Number(ing.protein ?? 2),
    carbs: Number(ing.carbs ?? 5),
    fat: Number(ing.fat ?? 1),
    fiber: Number(ing.fiber ?? 2),
    allergens: ing.allergens || [],
    dietTags: ing.dietTags || ['Vegan', 'Gluten-Free'],
    swirlColor: ing.swirlColor,
  };

  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user) {
      const { data, error } = await supabase
        .from('ingredients')
        .upsert(
          {
            name: record.name,
            slug: record.slug,
            pexels_query: record.pexelsQuery,
            category: record.category,
            price: record.price,
            calories: record.calories,
            protein: record.protein,
            carbs: record.carbs,
            fat: record.fat,
            fiber: record.fiber,
            allergens: record.allergens,
            diet_tags: record.dietTags,
            swirl_color: record.swirlColor || null,
          },
          { onConflict: 'slug' }
        )
        .select()
        .single();
      if (!error && data) return mapIngredientRow(data);
    }
  }

  const list = readLocal<Ingredient[]>(STORE_KEYS.INGREDIENTS, MOCK_INGREDIENTS);
  const exists = list.some((i) => i.id === record.id);
  const next = exists ? list.map((i) => (i.id === record.id ? record : i)) : [record, ...list];
  writeLocal(STORE_KEYS.INGREDIENTS, next);
  return record;
}

export async function deleteIngredient(id: string): Promise<void> {
  if (supabase && isUuid(id)) {
    const { error } = await supabase.from('ingredients').delete().eq('id', id);
    if (!error) return;
  }
  const list = readLocal<Ingredient[]>(STORE_KEYS.INGREDIENTS, MOCK_INGREDIENTS);
  writeLocal(
    STORE_KEYS.INGREDIENTS,
    list.filter((i) => i.id !== id)
  );
}

export async function updatePlan(plan: MembershipPlan): Promise<MembershipPlan> {
  if (supabase && isUuid(plan.id)) {
    await supabase
      .from('membership_plans')
      .update({
        monthly_price: plan.monthlyPrice,
        yearly_price: plan.yearlyPrice,
        discount_percent: plan.discountPercent,
      })
      .eq('id', plan.id);
  }
  const plans = readLocal<MembershipPlan[]>(STORE_KEYS.PLANS, MOCK_PLANS);
  const next = plans.map((p) => (p.id === plan.id ? plan : p));
  writeLocal(STORE_KEYS.PLANS, next);
  return plan;
}

export async function saveCoupon(coupon: Partial<Coupon> & { code: string }): Promise<Coupon> {
  const record: Coupon = {
    id: coupon.id || `coup_${Date.now()}`,
    code: coupon.code.toUpperCase(),
    description: coupon.description || 'Special FreshFit discount',
    discountType: coupon.discountType || 'percent',
    discountValue: Number(coupon.discountValue ?? 10),
    minOrderAmount: Number(coupon.minOrderAmount ?? 10),
    isActive: coupon.isActive ?? true,
  };

  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user) {
      const { data, error } = await supabase
        .from('coupons')
        .upsert(
          {
            code: record.code,
            description: record.description,
            discount_type: record.discountType,
            discount_value: record.discountValue,
            min_order_amount: record.minOrderAmount,
            is_active: record.isActive,
          },
          { onConflict: 'code' }
        )
        .select()
        .single();
      if (!error && data) {
        return {
          id: data.id,
          code: data.code,
          description: data.description,
          discountType: data.discount_type,
          discountValue: Number(data.discount_value),
          minOrderAmount: Number(data.min_order_amount),
          isActive: Boolean(data.is_active),
        };
      }
    }
  }

  const list = readLocal<Coupon[]>(STORE_KEYS.COUPONS, MOCK_COUPONS);
  const exists = list.some((c) => c.id === record.id);
  const next = exists ? list.map((c) => (c.id === record.id ? record : c)) : [record, ...list];
  writeLocal(STORE_KEYS.COUPONS, next);
  return record;
}

export async function deleteCoupon(id: string): Promise<void> {
  if (supabase && isUuid(id)) {
    const { error } = await supabase.from('coupons').delete().eq('id', id);
    if (!error) return;
  }
  const list = readLocal<Coupon[]>(STORE_KEYS.COUPONS, MOCK_COUPONS);
  writeLocal(
    STORE_KEYS.COUPONS,
    list.filter((c) => c.id !== id)
  );
}
