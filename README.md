# FreshFit Salads

An organic diet salad ordering web application with an interactive **Build Your Own Salad** studio, nutritional macro calculator, and **Sprout / Garden / Forest** membership system.

## Live Demo

- **Live Site:** https://freshfit-salads.netlify.app/

![FreshFit Salads Demo](https://github.com/user-attachments/assets/1753a34e-4f31-440a-914e-7431cfae463b)

## Features

- **Nature-Inspired Storefront**: Auto-advancing hero slideshow with Ken Burns motion, swipe/hover controls, and a glassmorphism headline card.
- **Chef-Crafted Diet Menu**: 13 curated salads with unique photography, dietary tags (`Keto`, `High-Protein`, `Vegan`, `Low-Carb`, `Gluten-Free`), search, calorie filtering, and per-user favorites.
- **Build Your Own Salad**: Interactive 36-ingredient bowl builder with studio macro photography, live nutrition and macro score breakdown, allergen warnings, and custom bowl saving.
- **Interactive Memberships**: Compare **Sprout**, **Garden**, and **Forest** tiers with a monthly/yearly billing toggle, automatic cart discounts, free salad credits, and delivery perks.
- **Supabase Auth & Persistence**: Email/password signup, login, logout, role-aware profile (`customer` / `admin`), per-user cart isolation, saved favorites, custom bowls, memberships, and order history. Syncs profile edits to both `public.profiles` and `auth.users` metadata.
- **Student Demo Mode**: Zero paid APIs, no Stripe keys, and no external image API keys — includes a safe local fallback if Supabase is unreachable.

## Tech Stack

- **Frontend:** React (Vite), TypeScript, Tailwind CSS
- **Routing & Animation:** React Router (`BrowserRouter`), Framer Motion, Lucide React
- **Backend & Database:** Supabase (PostgreSQL, Auth, Row Level Security)
- **Hosting:** Netlify

## Local Setup

1. Clone this repository and install dependencies:
   ```bash
   git clone https://github.com
   cd FreshFit-Salads-App
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Supabase values:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
   ```
3. Run the SQL script in `supabase/schema.sql` inside your Supabase **SQL Editor**.
   - *Optional:* In Supabase **Authentication → Providers → Email**, turn off **Confirm email** if you want new student/demo signups to log in immediately.
4. Start the dev server:
   ```bash
   npm run dev
   ```

## Author

**Menaka V** — Aspiring Data Analyst | Exploring GenAI & Web Tools
- **GitHub:** [github.com/Menaka-v](https://github.com/Menaka-v)
- **LinkedIn:** [linkedin.com/in/menaka-v-b68360315](https://www.linkedin.com/in/menaka-v-b68360315/)


## License

Built for learning and portfolio demonstration.
