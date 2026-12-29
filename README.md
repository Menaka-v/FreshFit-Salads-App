# FreshFit Salads

An organic diet salad ordering web application with an interactive **Build Your Own Salad** studio, nutritional macro calculator, and **Sprout / Garden / Forest** membership system.

## Live Demo

- **Live Site:** https://freshfit-salads.netlify.app/
- **Preview GIF:**

![FreshFit Salads Demo](./docs/demo.gif)<img width="800" height="354" alt="ScreenRecording2026-12-29150617-ezgif com-video-to-gif-converter" src="https://github.com/user-attachments/assets/1753a34e-4f31-440a-914e-7431cfae463b" />


## Features

- **Nature-Inspired Storefront**: Auto-advancing hero slideshow with Ken Burns motion, swipe/hover controls, and glassmorphism headline card.
- **Chef-Crafted Diet Menu**: 13 curated salads with unique photography, dietary tags (`Keto`, `High-Protein`, `Vegan`, `Low-Carb`, `Gluten-Free`), search, calorie filtering, and per-user favorites.
- **Build Your Own Salad**: Interactive 36-ingredient bowl builder with unique studio macro photography, live nutrition & macro score breakdown, allergen warnings, and custom bowl saving.
- **Interactive Memberships**: Compare **Sprout**, **Garden**, and **Forest** tiers with monthly/yearly billing toggle, automatic cart discounts, free salad credits, and delivery perks.
- **Supabase Auth & Persistence**: Email/password signup, login, logout, role-aware profile (`customer` / `admin`), per-user cart isolation, saved favorites, custom bowls, memberships, and order history. Syncs profile edits to both `public.profiles` and `auth.users` metadata.
- **Student Demo Mode**: Zero paid APIs, no Stripe keys, no external image API keys — includes a safe local fallback if Supabase is unreachable.

## Tech Stack

- React (Vite) + TypeScript + Tailwind CSS
- React Router (`BrowserRouter`)
- Framer Motion + `lucide-react`
- Supabase (PostgreSQL + Auth + Row Level Security)

## Local Setup

1. Clone this repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Supabase values:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
   ```
3. Run the SQL script in `supabase/schema.sql` inside your Supabase **SQL Editor**.
   - Optional: In Supabase **Authentication → Providers → Email**, turn off **Confirm email** if you want new student/demo signups to log in immediately.
4. Start the dev server:
   ```bash
   npm run dev
   ```
## License

Built for learning and portfolio demonstration.
