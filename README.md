# SR HOMECARE PRODUCTS — E-Commerce Web Application

Mobile-first e-commerce storefront and integrated admin dashboard for **SR HOMECARE PRODUCTS**, built with React, Vite, JavaScript, Tailwind CSS, React Router, Zustand, and Supabase.

## Tech Stack

- **Frontend:** React.js, Vite, JavaScript, Tailwind CSS, Lucide React
- **Routing:** React Router DOM (`vercel.json` SPA rewrite included)
- **State Management:** Zustand (cart persisted to `localStorage`, language persisted to `localStorage`)
- **Backend / Auth / Storage:** Supabase (PostgreSQL, Google OAuth, Storage bucket `product-images`, RLS)
- **Deployment:** Vercel

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Fill in your existing Supabase project credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   ```

## Static Assets Directory (`public/assets/`)

Upload your actual brand artwork to these exact paths (clean fallbacks are rendered automatically if any file is missing):

- `public/assets/brand/logo.svg` — Main desktop logo
- `public/assets/brand/logo-icon.svg` — Mobile icon logo
- `public/assets/brand/favicon.png` — Browser favicon
- `public/assets/hero/hero-background.webp` — Homepage hero artwork
- `public/assets/categories/home-care.webp` — Home Care category image
- `public/assets/categories/pooja-items.webp` — Pooja Items category image
- `public/assets/placeholders/product-placeholder.webp` — Fallback product image

Dynamic product photos are uploaded via `/admin/products` to the Supabase Storage bucket `product-images`.

## Required Backend Supabase Edge Functions

To keep pricing, stock reservation, and payments secure under RLS, deploy the following Supabase Edge Functions:

1. `calculate-delivery` — Validates Tamil Nadu state, checks `delivery_zones`, returns authoritative delivery charge, minimum order amount, and UPI/COD eligibility.
2. `create-order` — Validates variant stock, recalculates prices/totals server-side, creates `orders` and `order_items`, and initiates Razorpay UPI or COD records.
3. `verify-razorpay-webhook` — Verifies Razorpay webhook signature and updates `payments` status.
4. `admin-update-order` — Verifies `admin_users` membership and updates `orders.order_status`.
5. `admin-record-cod` — Verifies `admin_users` membership and records COD payment collection.
6. `admin-adjust-stock` — Verifies `admin_users` membership and updates `product_variants.stock`.
