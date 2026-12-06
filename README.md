# SR HOMECARE PRODUCTS — E-Commerce Web Application

Mobile-first, bilingual (English & Tamil) e-commerce storefront and integrated admin dashboard for **SR HOMECARE PRODUCTS** (Home Care & Pooja Essentials), serving customers across Tamil Nadu with Razorpay UPI and Kanchipuram Cash on Delivery (COD).

For detailed technical and API documentation of the frontend modules, Edge Functions, and database schema, see [documentation.md](./documentation.md).

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS 3, React Router DOM 7 (`vercel.json` SPA rewrite included), Lucide React
- **State Management:** Zustand 5 (cart and language persisted to `localStorage`)
- **Backend / Auth / Storage:** Supabase (PostgreSQL, Google OAuth, Storage bucket `product-images`, Row-Level Security, Deno Edge Functions)
- **Payments:** Razorpay Standard Checkout (UPI) & Webhook verification, plus Cash on Delivery (Kanchipuram only)
- **Deployment:** Vercel (frontend) & Supabase Edge Functions (backend)

## Project Structure

```text
├── public/assets/              # Static brand, hero, category, and placeholder images
├── src/
│   ├── admin/                  # Admin dashboard pages (products, orders, inventory, delivery, etc.)
│   ├── components/             # Layout, home sections, product cards, shared UI components
│   ├── hooks/                  # AuthProvider / useAuth and useTranslation
│   ├── lib/                    # Supabase client and storage URL helpers
│   ├── pages/                  # Storefront, cart, checkout, account, and order pages
│   ├── services/               # Supabase & Edge Function API service layer
│   ├── store/                  # Zustand stores (cartStore, languageStore)
│   └── utils/                  # Formatting, Razorpay script loader, EN/TA translations
├── supabase/
│   ├── functions/              # Supabase Edge Functions + _shared helpers
│   └── migrations/             # SQL migrations for profiles RLS, backfill, and signup trigger
├── .env.example                # Required Vite environment variables
└── vercel.json                 # Vercel SPA rewrite configuration
```

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Set your Supabase project credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Build or preview for production:**
   ```bash
   npm run build
   npm run preview
   ```

## Database Setup (`supabase/migrations/`)

Run the SQL scripts in the **Supabase SQL Editor** in order:
1. `supabase/migrations/001_profiles_rls.sql` — Enables RLS on `public.profiles` and creates `profiles_select_own`, `profiles_insert_own`, and `profiles_update_own` policies.
2. `supabase/migrations/002_profiles_auto_create.sql` — Backfills missing `public.profiles` rows for existing `auth.users` and installs the `on_auth_user_created` trigger (`public.handle_new_user()`) so orders never fail on `orders_user_id_fkey`.

## Supabase Edge Functions (`supabase/functions/`)

Pricing, delivery verification, order creation, stock updates, and admin mutations are handled server-side by 7 Supabase Edge Functions:

| Function | Purpose |
|---|---|
| `calculate-delivery` | Validates Tamil Nadu state, matches `delivery_zones` by PIN code or district, applies Kanchipuram ₹20 / COD rules, and checks minimum order amount. |
| `create-razorpay-order` | Authenticates customer, validates stock and delivery zone server-side, ensures `profiles` row exists, creates `orders`, `order_items`, and `payments`, and handles COD or creates a Razorpay order. |
| `verify-razorpay-payment` | Verifies Razorpay checkout HMAC-SHA256 signature, marks payment `captured` and order `confirmed`/`paid` idempotently, and decrements variant stock. |
| `razorpay-webhook` | Verifies `x-razorpay-signature` and handles `payment.captured`, `order.paid`, and `payment.failed` Razorpay webhook events. |
| `admin-update-order` | Verifies `admin_users` membership and updates `orders.order_status`. |
| `admin-record-cod` | Verifies `admin_users` membership and records COD payment collection (`orders.payment_status = 'paid'`, `payments.status = 'collected'`). |
| `admin-adjust-stock` | Verifies `admin_users` membership and updates `product_variants.stock`. |

### Required Edge Function Secrets

Configure these secrets in your Supabase project before deploying:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

### Deploying Edge Functions

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase functions deploy calculate-delivery create-razorpay-order verify-razorpay-payment razorpay-webhook admin-update-order admin-record-cod admin-adjust-stock
```

## Static Assets (`public/assets/`)

Static images are stored under `public/assets/` (with graceful fallbacks rendered automatically when files are missing):
- `public/assets/brand/logo.png` — Brand logo in header
- `public/assets/hero/hero.png` — Homepage hero background artwork
- `public/assets/categories/home-care.webp` — Home Care category card image
- `public/assets/categories/pooja-items.webp` — Pooja Items category card image
- `public/assets/placeholders/product-placeholder.webp` — Fallback product image

Dynamic product photos are uploaded via `/admin/products` to the Supabase Storage bucket `product-images`.

## Deployment (Vercel)

- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- **SPA Routing:** Handled by `vercel.json` (`/(.*) -> /index.html`).
