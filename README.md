# FreshFit Salads

An organic diet salad ordering web application with an interactive **Build Your Own Salad** studio, nutritional macro calculator, and **Sprout / Garden / Forest** membership system.

## Live Demo

- **Live Site:** _Add your Netlify URL here after deploying (e.g., `https://freshfit-salads.netlify.app`)_
- **Preview GIF:**

![FreshFit Salads Demo](./docs/demo.gif)

> **How to add your recorded demo GIF:**
> 1. Record a short 10–20 second screen clip walking through the Hero slideshow, Menu, Build Your Own Salad, and Membership cards.
> 2. Convert the video to a GIF (using a free tool like [ezgif.com/video-to-gif](https://ezgif.com/video-to-gif) or ScreenToGif, keeping it under 10 MB).
> 3. In GitHub, open this repository → click **Add file → Upload files**, create a `docs/` folder by naming the file `docs/demo.gif` (or simply drag-and-drop your GIF directly into the GitHub `README.md` editor to auto-embed it), and commit.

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

## Deploy to Netlify

This project already includes `netlify.toml` and `public/_redirects` so React Router routes (`/menu`, `/builder`, `/pricing`, `/profile`, etc.) work cleanly on page refresh.

1. Push this repository to GitHub.
2. Sign in to [Netlify](https://app.netlify.com/) → **Add new site → Import an existing project → GitHub**.
3. Select your `freshfit-salads` repository.
4. Confirm the build settings (auto-detected from `netlify.toml`):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
5. Open **Site configuration → Environment variables** and add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Click **Deploy site**.

## License

Built for learning and portfolio demonstration.
