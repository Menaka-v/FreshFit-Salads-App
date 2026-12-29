-- FreshFit Salads — Supabase PostgreSQL Schema, RLS Policies & Seed Data
-- Paste this entire script into the Supabase SQL Editor and click "Run".

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES (extends auth.users with role, dietary preferences, allergies, addresses)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'FreshFit Guest',
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  phone TEXT DEFAULT '',
  saved_addresses JSONB NOT NULL DEFAULT '[]'::jsonb,
  dietary_preferences TEXT[] NOT NULL DEFAULT '{}',
  allergies TEXT[] NOT NULL DEFAULT '{}',
  calorie_goal INTEGER NOT NULL DEFAULT 2000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Automatically create a profile row whenever a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_diet TEXT[];
  v_allergies TEXT[];
  v_calories INTEGER;
BEGIN
  v_diet := COALESCE(
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(NEW.raw_user_meta_data->'dietary_preferences', '[]'::jsonb))),
    '{}'::TEXT[]
  );
  v_allergies := COALESCE(
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(NEW.raw_user_meta_data->'allergies', '[]'::jsonb))),
    '{}'::TEXT[]
  );
  v_calories := COALESCE(NULLIF(NEW.raw_user_meta_data->>'calorie_goal', '')::INTEGER, 2000);

  INSERT INTO public.profiles (id, name, email, role, dietary_preferences, allergies, calorie_goal)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), NULLIF(NEW.raw_user_meta_data->>'name', ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    'customer',
    v_diet,
    v_allergies,
    v_calories
  )
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    email = EXCLUDED.email;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Backfill any auth.users that were created before the trigger was installed
INSERT INTO public.profiles (id, name, email, role)
SELECT
  u.id,
  COALESCE(NULLIF(u.raw_user_meta_data->>'full_name', ''), NULLIF(u.raw_user_meta_data->>'name', ''), split_part(u.email, '@', 1)),
  u.email,
  'customer'
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

-- 2. INGREDIENTS (for Build Your Own Salad)
CREATE TABLE IF NOT EXISTS public.ingredients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  pexels_query TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('base', 'protein', 'veggie', 'topping', 'dressing')),
  price NUMERIC(6,2) NOT NULL DEFAULT 0,
  calories INTEGER NOT NULL DEFAULT 0,
  protein NUMERIC(5,1) NOT NULL DEFAULT 0,
  carbs NUMERIC(5,1) NOT NULL DEFAULT 0,
  fat NUMERIC(5,1) NOT NULL DEFAULT 0,
  fiber NUMERIC(5,1) NOT NULL DEFAULT 0,
  allergens TEXT[] NOT NULL DEFAULT '{}',
  diet_tags TEXT[] NOT NULL DEFAULT '{}',
  swirl_color TEXT DEFAULT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SALADS (Chef-Crafted Diet Salads)
CREATE TABLE IF NOT EXISTS public.salads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  image_slug TEXT NOT NULL,
  pexels_query TEXT NOT NULL,
  price NUMERIC(6,2) NOT NULL,
  calories INTEGER NOT NULL,
  protein NUMERIC(5,1) NOT NULL,
  carbs NUMERIC(5,1) NOT NULL,
  fat NUMERIC(5,1) NOT NULL,
  fiber NUMERIC(5,1) NOT NULL,
  diet_tags TEXT[] NOT NULL DEFAULT '{}',
  allergens TEXT[] NOT NULL DEFAULT '{}',
  ingredients TEXT[] NOT NULL DEFAULT '{}',
  popularity INTEGER NOT NULL DEFAULT 50,
  rating_avg NUMERIC(2,1) NOT NULL DEFAULT 4.8,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. CUSTOM SALADS
CREATE TABLE IF NOT EXISTS public.custom_salads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Green Glow Bowl',
  size TEXT NOT NULL DEFAULT 'regular' CHECK (size IN ('small', 'regular', 'large')),
  ingredient_ids UUID[] NOT NULL DEFAULT '{}',
  ingredient_names TEXT[] NOT NULL DEFAULT '{}',
  total_price NUMERIC(6,2) NOT NULL,
  total_calories INTEGER NOT NULL,
  total_protein NUMERIC(5,1) NOT NULL,
  total_carbs NUMERIC(5,1) NOT NULL,
  total_fat NUMERIC(5,1) NOT NULL,
  total_fiber NUMERIC(5,1) NOT NULL,
  allergens TEXT[] NOT NULL DEFAULT '{}',
  salad_score INTEGER NOT NULL DEFAULT 88,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. MEMBERSHIP PLANS
CREATE TABLE IF NOT EXISTS public.membership_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL CHECK (slug IN ('sprout', 'garden', 'forest')),
  tagline TEXT NOT NULL,
  monthly_price NUMERIC(6,2) NOT NULL,
  yearly_price NUMERIC(6,2) NOT NULL,
  discount_percent INTEGER NOT NULL DEFAULT 0,
  free_delivery BOOLEAN NOT NULL DEFAULT FALSE,
  priority_delivery BOOLEAN NOT NULL DEFAULT FALSE,
  free_salads_per_month INTEGER NOT NULL DEFAULT 0,
  weekly_nutrition_report BOOLEAN NOT NULL DEFAULT FALSE,
  personalized_meal_plan BOOLEAN NOT NULL DEFAULT FALSE,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  features TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. MEMBERSHIPS (User active/paused/cancelled plan)
CREATE TABLE IF NOT EXISTS public.memberships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.membership_plans(id),
  billing_cycle TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled')),
  free_salads_remaining INTEGER NOT NULL DEFAULT 0,
  total_saved NUMERIC(8,2) NOT NULL DEFAULT 0,
  renewal_date TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. COUPONS
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value NUMERIC(6,2) NOT NULL,
  min_order_amount NUMERIC(6,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. ORDERS & ORDER ITEMS
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_number TEXT UNIQUE NOT NULL,
  subtotal NUMERIC(8,2) NOT NULL,
  member_discount NUMERIC(8,2) NOT NULL DEFAULT 0,
  coupon_code TEXT,
  coupon_discount NUMERIC(8,2) NOT NULL DEFAULT 0,
  delivery_fee NUMERIC(6,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(8,2) NOT NULL,
  delivery_address JSONB NOT NULL,
  delivery_time_slot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Placed' CHECK (status IN ('Placed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('salad', 'custom')),
  salad_id UUID REFERENCES public.salads(id) ON DELETE SET NULL,
  custom_salad_id UUID REFERENCES public.custom_salads(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  image_slug TEXT NOT NULL,
  unit_price NUMERIC(6,2) NOT NULL,
  calories INTEGER NOT NULL DEFAULT 0,
  protein NUMERIC(5,1) NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1,
  notes TEXT DEFAULT ''
);

-- 9. FAVORITES
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  salad_id UUID REFERENCES public.salads(id) ON DELETE CASCADE,
  custom_salad_id UUID REFERENCES public.custom_salads(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_salads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

-- Helper function to check admin role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Public catalog read access
DROP POLICY IF EXISTS "Public read ingredients" ON public.ingredients;
CREATE POLICY "Public read ingredients" ON public.ingredients FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Admin manage ingredients" ON public.ingredients;
CREATE POLICY "Admin manage ingredients" ON public.ingredients FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Public read salads" ON public.salads;
CREATE POLICY "Public read salads" ON public.salads FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Admin manage salads" ON public.salads;
CREATE POLICY "Admin manage salads" ON public.salads FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Public read membership plans" ON public.membership_plans;
CREATE POLICY "Public read membership plans" ON public.membership_plans FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Admin manage membership plans" ON public.membership_plans;
CREATE POLICY "Admin manage membership plans" ON public.membership_plans FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Public read active coupons" ON public.coupons;
CREATE POLICY "Public read active coupons" ON public.coupons FOR SELECT USING (is_active = TRUE OR public.is_admin());
DROP POLICY IF EXISTS "Admin manage coupons" ON public.coupons;
CREATE POLICY "Admin manage coupons" ON public.coupons FOR ALL USING (public.is_admin());

-- User-scoped tables
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users manage own custom salads" ON public.custom_salads;
CREATE POLICY "Users manage own custom salads" ON public.custom_salads FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own memberships" ON public.memberships;
CREATE POLICY "Users manage own memberships" ON public.memberships FOR ALL USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Users read own orders" ON public.orders;
CREATE POLICY "Users read own orders" ON public.orders FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Users insert own orders" ON public.orders;
CREATE POLICY "Users insert own orders" ON public.orders FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admin update orders" ON public.orders;
CREATE POLICY "Admin update orders" ON public.orders FOR UPDATE USING (public.is_admin() OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users read own order items" ON public.order_items;
CREATE POLICY "Users read own order items" ON public.order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
);
DROP POLICY IF EXISTS "Users insert own order items" ON public.order_items;
CREATE POLICY "Users insert own order items" ON public.order_items FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users manage own favorites" ON public.favorites;
CREATE POLICY "Users manage own favorites" ON public.favorites FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- SEED DATA (3 Membership Plans, 30+ Ingredients, 12+ Salads, 3 Coupons)
-- ============================================================================
INSERT INTO public.membership_plans (name, slug, tagline, monthly_price, yearly_price, discount_percent, free_delivery, priority_delivery, free_salads_per_month, weekly_nutrition_report, personalized_meal_plan, is_popular, features) VALUES
('Sprout', 'sprout', 'For weekly fresh lunch lovers', 9.99, 99.90, 5, FALSE, FALSE, 0, FALSE, FALSE, FALSE, ARRAY['5% automatic discount on every order', 'Full access to Build Your Own Salad', 'Saved allergy & dietary profile']),
('Garden', 'garden', 'Our most popular daily wellness plan', 24.99, 249.90, 12, TRUE, FALSE, 2, TRUE, FALSE, TRUE, ARRAY['12% automatic discount on all orders', 'Free doorstep delivery on every order', '2 free custom salads per month', 'Weekly nutrition & macro report']),
('Forest', 'forest', 'For dedicated nutrition & athletes', 49.99, 499.90, 20, TRUE, TRUE, 8, TRUE, TRUE, FALSE, ARRAY['20% automatic discount on all orders', 'Free priority delivery window', '8 free salads per month', 'Personalized weekly meal plan'])
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_amount) VALUES
('SPROUT10', '10% off any fresh salad order', 'percent', 10, 10),
('FRESH15', '15% off orders $25 or more', 'percent', 15, 25),
('GARDEN5', '$5 off any custom bowl', 'fixed', 5, 15)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.ingredients (name, slug, pexels_query, category, price, calories, protein, carbs, fat, fiber, allergens, diet_tags, swirl_color) VALUES
('Baby Spinach', 'baby-spinach', 'fresh baby spinach leaves top view', 'base', 2.50, 25, 3, 4, 0, 2, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('Massaged Kale', 'massaged-kale', 'fresh green kale leaves closeup', 'base', 2.75, 35, 3, 6, 0.5, 3, '{}', ARRAY['Vegan','Low-Carb','Gluten-Free'], NULL),
('Crisp Romaine', 'crisp-romaine', 'fresh romaine lettuce chopped', 'base', 2.25, 20, 2, 3, 0, 2, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('Tri-Color Quinoa', 'tri-color-quinoa', 'cooked quinoa grain bowl top view', 'base', 3.50, 140, 6, 24, 2, 4, '{}', ARRAY['Vegan','Gluten-Free','High-Protein'], NULL),
('Arugula Greens', 'arugula-greens', 'fresh arugula rocket leaves', 'base', 3.00, 22, 2, 3, 0.5, 2, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('Spring Mix', 'spring-mix', 'mixed salad greens leaves', 'base', 2.50, 22, 2, 3, 0, 2, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),

('Herb-Grilled Chicken', 'herb-grilled-chicken', 'sliced grilled chicken breast healthy', 'protein', 4.50, 185, 34, 1, 4, 0, '{}', ARRAY['Keto','Low-Carb','High-Protein','Gluten-Free'], NULL),
('Wild Seared Salmon', 'wild-seared-salmon', 'grilled salmon fillet healthy', 'protein', 6.25, 240, 30, 0, 13, 0, ARRAY['fish'], ARRAY['Keto','Low-Carb','High-Protein','Gluten-Free'], NULL),
('Crispy Sesame Tofu', 'crispy-sesame-tofu', 'crispy golden tofu cubes', 'protein', 3.75, 165, 18, 6, 8, 2, ARRAY['soy','sesame'], ARRAY['Vegan','High-Protein','Gluten-Free'], NULL),
('Spiced Grilled Paneer', 'spiced-grilled-paneer', 'grilled paneer cottage cheese cubes', 'protein', 4.25, 220, 19, 4, 15, 0, ARRAY['dairy'], ARRAY['Keto','Low-Carb','High-Protein','Gluten-Free'], NULL),
('Soft-Boiled Egg', 'soft-boiled-egg', 'halved boiled egg yolk', 'protein', 2.25, 80, 7, 1, 5, 0, ARRAY['eggs'], ARRAY['Keto','Low-Carb','High-Protein','Gluten-Free'], NULL),
('Roasted Chickpeas', 'roasted-chickpeas', 'roasted chickpeas healthy snack', 'protein', 2.50, 135, 8, 21, 3, 6, '{}', ARRAY['Vegan','Gluten-Free','High-Protein'], NULL),
('Black Beans', 'black-beans', 'cooked black beans bowl', 'protein', 2.25, 120, 8, 20, 0.5, 7, '{}', ARRAY['Vegan','Gluten-Free'], NULL),

('Cherry Tomatoes', 'cherry-tomatoes', 'fresh red cherry tomatoes halved', 'veggie', 1.00, 18, 1, 4, 0, 1, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('English Cucumber', 'english-cucumber', 'fresh sliced green cucumber', 'veggie', 0.85, 12, 0.5, 2, 0, 1, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('Ripe Avocado', 'ripe-avocado', 'sliced fresh green avocado', 'veggie', 2.25, 120, 2, 6, 11, 5, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('Purple Cabbage', 'purple-cabbage', 'shredded red purple cabbage', 'veggie', 0.90, 16, 1, 3, 0, 2, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('Shelled Edamame', 'shelled-edamame', 'fresh green edamame beans', 'veggie', 1.50, 75, 7, 6, 3, 3, ARRAY['soy'], ARRAY['Vegan','High-Protein','Gluten-Free'], NULL),
('Charred Sweet Corn', 'charred-sweet-corn', 'roasted yellow sweet corn kernels', 'veggie', 1.10, 65, 2, 14, 1, 2, '{}', ARRAY['Vegan','Gluten-Free'], NULL),
('Rainbow Bell Peppers', 'rainbow-bell-peppers', 'diced colorful bell peppers', 'veggie', 1.00, 20, 1, 4, 0, 1.5, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('Shredded Carrots', 'shredded-carrots', 'fresh orange carrot ribbons', 'veggie', 0.85, 22, 0.5, 5, 0, 1.5, '{}', ARRAY['Vegan','Gluten-Free'], NULL),
('Sugar Snap Peas', 'sugar-snap-peas', 'fresh green sugar snap peas', 'veggie', 1.25, 26, 2, 5, 0, 2, '{}', ARRAY['Vegan','Low-Carb','Gluten-Free'], NULL),

('Feta Crumbles', 'feta-crumbles', 'white feta cheese crumbles', 'topping', 1.75, 75, 4, 1, 6, 0, ARRAY['dairy'], ARRAY['Keto','Low-Carb','Gluten-Free'], NULL),
('Creamy Goat Cheese', 'creamy-goat-cheese', 'goat cheese crumbles', 'topping', 1.95, 80, 5, 0, 7, 0, ARRAY['dairy'], ARRAY['Keto','Low-Carb','Gluten-Free'], NULL),
('Shaved Parmesan', 'shaved-parmesan', 'shaved parmesan cheese flakes', 'topping', 1.65, 70, 6, 1, 5, 0, ARRAY['dairy'], ARRAY['Keto','Low-Carb','High-Protein','Gluten-Free'], NULL),
('Toasted Walnuts', 'toasted-walnuts', 'raw walnut halves nuts', 'topping', 1.85, 110, 3, 2, 11, 1, ARRAY['nuts'], ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('Pumpkin Seeds', 'pumpkin-seeds', 'green pepitas pumpkin seeds', 'topping', 1.25, 85, 4, 2, 7, 1, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], NULL),
('Organic Hemp Hearts', 'organic-hemp-hearts', 'hemp seeds closeup', 'topping', 1.50, 90, 5, 1, 8, 1, '{}', ARRAY['Vegan','Keto','Low-Carb','High-Protein','Gluten-Free'], NULL),
('Fresh Blueberries', 'fresh-blueberries', 'fresh organic blueberries', 'topping', 1.60, 42, 0.5, 10, 0, 2, '{}', ARRAY['Vegan','Gluten-Free'], NULL),
('Pomegranate Arils', 'pomegranate-arils', 'ruby pomegranate seeds', 'topping', 1.65, 48, 1, 11, 0.5, 2, '{}', ARRAY['Vegan','Gluten-Free'], NULL),

('Lemon-Herb Vinaigrette', 'lemon-herb-vinaigrette', 'olive oil lemon herb dressing', 'dressing', 0.75, 85, 0, 2, 9, 0, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], '#D9C25B'),
('Greek Yogurt Caesar', 'greek-yogurt-caesar', 'creamy white yogurt dressing', 'dressing', 0.95, 70, 3, 3, 5, 0, ARRAY['dairy'], ARRAY['Low-Carb','Gluten-Free'], '#EAE6D8'),
('Lemon-Tahini Swirl', 'lemon-tahini-swirl', 'creamy tahini sesame dressing', 'dressing', 0.95, 95, 3, 4, 8, 1, ARRAY['sesame'], ARRAY['Vegan','Low-Carb','Gluten-Free'], '#DFC89D'),
('Cilantro-Lime Yogurt', 'cilantro-lime-yogurt', 'green herb yogurt dressing', 'dressing', 0.85, 60, 3, 3, 4, 0, ARRAY['dairy'], ARRAY['Low-Carb','Gluten-Free'], '#8AB17D'),
('Aged Balsamic Glaze', 'aged-balsamic-glaze', 'dark balsamic vinegar drizzle', 'dressing', 0.75, 45, 0, 9, 0, 0, '{}', ARRAY['Vegan','Gluten-Free'], '#5C3A28'),
('Mint-Citrus Cold Press', 'mint-citrus-cold-press', 'fresh mint lemon dressing', 'dressing', 0.85, 55, 0, 2, 5, 0, '{}', ARRAY['Vegan','Keto','Low-Carb','Gluten-Free'], '#A3C978')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.salads (name, slug, description, image_slug, pexels_query, price, calories, protein, carbs, fat, fiber, diet_tags, allergens, ingredients, popularity, rating_avg, is_featured) VALUES
('Mediterranean Quinoa Chicken', 'mediterranean-quinoa-chicken', 'Herb-grilled chicken breast over tri-color quinoa and baby greens with cherry tomatoes, crisp cucumber, Kalamata olives, crumbled feta, and lemon-herb vinaigrette.', 'mediterranean-quinoa', 'mediterranean quinoa chicken salad bowl', 14.95, 485, 38, 34, 21, 7, ARRAY['High-Protein','Gluten-Free'], ARRAY['dairy'], ARRAY['Tri-Color Quinoa','Herb-Grilled Chicken','Cherry Tomatoes','English Cucumber','Feta Crumbles','Lemon-Herb Vinaigrette'], 96, 4.9, TRUE),
('Keto Wild Salmon & Avocado', 'keto-wild-salmon-avocado', 'Wild-caught seared salmon with sliced Hass avocado, soft-boiled egg, toasted pumpkin seeds, and peppery arugula dressed in extra-virgin olive oil.', 'salmon-avocado', 'salmon avocado keto salad bowl', 17.50, 520, 39, 8, 36, 6, ARRAY['Keto','Low-Carb','High-Protein','Gluten-Free'], ARRAY['fish','eggs'], ARRAY['Arugula Greens','Wild Seared Salmon','Ripe Avocado','Soft-Boiled Egg','Pumpkin Seeds','Lemon-Herb Vinaigrette'], 98, 4.9, TRUE),
('Rainbow Sesame Tofu Crunch', 'rainbow-sesame-tofu-crunch', 'Golden crispy sesame tofu over massaged kale, purple cabbage, shelled edamame, sweet mango, and ribboned carrots with lemon-tahini swirl.', 'rainbow-tofu', 'vegan rainbow tofu buddha bowl salad', 13.75, 430, 26, 36, 19, 9, ARRAY['Vegan','Gluten-Free','High-Protein'], ARRAY['soy','sesame'], ARRAY['Massaged Kale','Crispy Sesame Tofu','Purple Cabbage','Shelled Edamame','Shredded Carrots','Lemon-Tahini Swirl'], 91, 4.8, TRUE),
('Harvest Kale Protein Caesar', 'harvest-kale-protein-caesar', 'Crisp romaine and massaged Tuscan kale tossed with sliced herb-roasted chicken, crunchy chickpeas, shaved parmesan, and light Greek yogurt Caesar.', 'kale-caesar', 'kale chicken caesar salad bowl', 14.25, 455, 42, 22, 18, 8, ARRAY['High-Protein','Low-Carb','Gluten-Free'], ARRAY['dairy'], ARRAY['Massaged Kale','Crisp Romaine','Herb-Grilled Chicken','Roasted Chickpeas','Shaved Parmesan','Greek Yogurt Caesar'], 94, 4.8, FALSE),
('Antioxidant Berry & Walnut', 'antioxidant-berry-walnut', 'Tender baby spinach topped with sweet strawberries, fresh blueberries, toasted walnuts, creamy goat cheese, and aged balsamic glaze.', 'berry-spinach', 'strawberry blueberry spinach walnut salad', 13.50, 345, 14, 24, 22, 6, ARRAY['Low-Carb','Gluten-Free'], ARRAY['dairy','nuts'], ARRAY['Baby Spinach','Fresh Blueberries','Toasted Walnuts','Creamy Goat Cheese','Aged Balsamic Glaze'], 85, 4.7, FALSE),
('Southwest Spiced Paneer Bowl', 'southwest-spiced-paneer-bowl', 'Char-grilled spiced paneer with black beans, fire-roasted sweet corn, ripe avocado, bell peppers, and cilantro-lime yogurt.', 'southwest-paneer', 'southwest black bean corn avocado salad', 14.50, 495, 28, 35, 26, 10, ARRAY['High-Protein','Gluten-Free'], ARRAY['dairy'], ARRAY['Crisp Romaine','Spiced Grilled Paneer','Black Beans','Charred Sweet Corn','Ripe Avocado','Cilantro-Lime Yogurt'], 89, 4.8, FALSE),
('Green Detox Mint & Hemp', 'green-detox-mint-hemp', 'Crisp spiralized cucumber, sugar snap peas, green apple slices, avocado, and organic hemp hearts over baby greens with mint-citrus dressing.', 'green-detox', 'green detox avocado cucumber apple salad', 12.50, 295, 11, 19, 18, 8, ARRAY['Vegan','Gluten-Free','Low-Carb'], '{}', ARRAY['Baby Spinach','English Cucumber','Sugar Snap Peas','Ripe Avocado','Organic Hemp Hearts','Mint-Citrus Cold Press'], 87, 4.7, FALSE),
('Double-Protein Chicken Cobb', 'double-protein-chicken-cobb', 'Double herb-grilled chicken breast, soft-boiled egg, avocado, cherry tomatoes, and shaved parmesan over crisp romaine.', 'double-protein-chicken-cobb', 'high protein chicken egg avocado salad', 15.95, 540, 51, 11, 29, 6, ARRAY['High-Protein','Keto','Low-Carb','Gluten-Free'], ARRAY['eggs','dairy'], ARRAY['Crisp Romaine','Herb-Grilled Chicken','Soft-Boiled Egg','Ripe Avocado','Cherry Tomatoes','Shaved Parmesan'], 92, 4.9, FALSE),
('Lean Chicken & Mint Greens', 'lean-chicken-mint-greens', 'Light calorie-conscious bowl pairing grilled chicken breast with snap peas, cucumber, baby spinach, and zero-sugar mint-citrus dressing.', 'lean-chicken-mint-greens', 'grilled chicken green cucumber salad', 13.95, 325, 36, 12, 13, 5, ARRAY['High-Protein','Low-Carb','Gluten-Free'], '{}', ARRAY['Baby Spinach','Herb-Grilled Chicken','English Cucumber','Sugar Snap Peas','Mint-Citrus Cold Press'], 88, 4.8, FALSE),
('Vegan Chickpea Mezze', 'vegan-chickpea-mezze', 'Plant-powered Mediterranean bowl with roasted chickpeas, tri-color quinoa, cherry tomatoes, cucumber, and lemon-tahini swirl.', 'vegan-chickpea-mezze', 'chickpea quinoa mediterranean vegan salad', 13.25, 440, 19, 48, 17, 11, ARRAY['Vegan','Gluten-Free'], ARRAY['sesame'], ARRAY['Tri-Color Quinoa','Roasted Chickpeas','Cherry Tomatoes','English Cucumber','Lemon-Tahini Swirl'], 84, 4.6, FALSE),
('Keto Salmon & Walnut Spinach', 'keto-salmon-walnut-spinach', 'Omega-3 powerhouse combining seared wild salmon, baby spinach, toasted walnuts, goat cheese, and lemon-herb vinaigrette.', 'keto-salmon-walnut-spinach', 'salmon spinach walnut salad', 18.25, 560, 37, 6, 42, 4, ARRAY['Keto','Low-Carb','High-Protein','Gluten-Free'], ARRAY['fish','nuts','dairy'], ARRAY['Baby Spinach','Wild Seared Salmon','Toasted Walnuts','Creamy Goat Cheese','Lemon-Herb Vinaigrette'], 83, 4.8, FALSE),
('Fiesta Vegan Black Bean', 'fiesta-vegan-black-bean', 'Zesty plant-based crunch with black beans, charred corn, crisp romaine, diced avocado, bell peppers, and lemon-herb vinaigrette.', 'fiesta-vegan-black-bean', 'vegan black bean corn avocado salad', 12.95, 390, 16, 44, 16, 13, ARRAY['Vegan','Gluten-Free'], '{}', ARRAY['Crisp Romaine','Black Beans','Charred Sweet Corn','Rainbow Bell Peppers','Ripe Avocado','Lemon-Herb Vinaigrette'], 82, 4.7, FALSE),
('Low-Carb Tofu & Edamame', 'low-carb-tofu-edamame', 'High-satiety plant protein bowl with crispy sesame tofu, edamame, purple cabbage, pumpkin seeds, and baby spinach.', 'low-carb-tofu-edamame', 'tofu edamame green salad bowl', 13.95, 385, 29, 15, 23, 8, ARRAY['Vegan','Low-Carb','High-Protein','Gluten-Free'], ARRAY['soy','sesame'], ARRAY['Baby Spinach','Crispy Sesame Tofu','Shelled Edamame','Purple Cabbage','Pumpkin Seeds','Lemon-Tahini Swirl'], 86, 4.8, FALSE)
ON CONFLICT (slug) DO NOTHING;
