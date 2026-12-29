export interface Address {
  id: string;
  label: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  instructions?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone?: string;
  savedAddresses: Address[];
  dietaryPreferences: string[];
  allergies: string[];
  calorieGoal: number;
}

export interface Salad {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageSlug: string;
  pexelsQuery: string;
  price: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  dietTags: string[];
  allergens: string[];
  ingredients: string[];
  popularity: number;
  ratingAvg: number;
  isFeatured: boolean;
}

export interface SaladRecommendation {
  salad: Salad;
  score: number;
  reason: string;
}

export type IngredientCategory = 'base' | 'protein' | 'veggie' | 'topping' | 'dressing';

export interface Ingredient {
  id: string;
  name: string;
  slug: string;
  pexelsQuery: string;
  category: IngredientCategory;
  price: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  allergens: string[];
  dietTags: string[];
  swirlColor?: string;
}

export interface IngredientPairing {
  ingredient: Ingredient;
  reason: string;
}

export interface CustomSalad {
  id: string;
  userId?: string;
  name: string;
  size: 'small' | 'regular' | 'large';
  ingredientIds: string[];
  ingredientNames: string[];
  totalPrice: number;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  allergens: string[];
  saladScore: number;
  notes: string;
  createdAt: string;
}

export interface CartItem {
  id: string;
  itemType: 'salad' | 'custom';
  saladId?: string;
  customSaladId?: string;
  name: string;
  imageSlug: string;
  pexelsQuery: string;
  unitPrice: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity: number;
  notes?: string;
  customSummary?: string;
}

export interface MembershipPlan {
  id: string;
  name: string;
  slug: 'sprout' | 'garden' | 'forest';
  tagline: string;
  monthlyPrice: number;
  yearlyPrice: number;
  discountPercent: number;
  freeDelivery: boolean;
  priorityDelivery: boolean;
  freeSaladsPerMonth: number;
  weeklyNutritionReport: boolean;
  personalizedMealPlan: boolean;
  isPopular?: boolean;
  features: string[];
}

export interface Membership {
  id: string;
  userId: string;
  planId: string;
  plan: MembershipPlan;
  billingCycle: 'monthly' | 'yearly';
  status: 'active' | 'paused' | 'cancelled';
  freeSaladsRemaining: number;
  totalSaved: number;
  renewalDate: string;
}

export type OrderStatus = 'Placed' | 'Preparing' | 'Out for Delivery' | 'Delivered' | 'Cancelled';

export interface Order {
  id: string;
  userId: string;
  orderNumber: string;
  items: CartItem[];
  subtotal: number;
  memberDiscount: number;
  couponCode?: string;
  couponDiscount: number;
  deliveryFee: number;
  totalAmount: number;
  deliveryAddress: Address;
  deliveryTimeSlot: string;
  status: OrderStatus;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  isActive: boolean;
}

export interface Review {
  id: string;
  saladId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}
