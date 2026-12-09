# SR HOMECARE PRODUCTS — E-Commerce Web Application

A mobile-first, bilingual (English & Tamil) e-commerce storefront with an integrated admin dashboard for **SR HOMECARE PRODUCTS**, offering Home Care and Pooja Essentials across Tamil Nadu.

The application supports Razorpay UPI payments and Cash on Delivery (COD) within Kanchipuram.

For detailed technical documentation covering frontend modules, Supabase Edge Functions, API integration, and database schema, see [documentation.md](./documentation.md).

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS 3, React Router DOM 7, Lucide React
- **State Management:** Zustand 5 (cart and language persisted to `localStorage`)
- **Backend / Authentication / Storage:** Supabase (PostgreSQL, Google OAuth, Storage, Row-Level Security, Deno Edge Functions)
- **Payments:** Razorpay Standard Checkout (UPI), Webhook Verification, and Cash on Delivery (Kanchipuram only)
- **Containerization:** Docker (multi-stage production build)
- **Deployment:** Vercel (frontend), Docker (containerized frontend), and Supabase Edge Functions (backend)

## Project Structure

```text
├── public/
│   └── assets/
│       ├── brand/              # Brand logo and favicon
│       ├── hero/               # Homepage hero artwork
│       ├── categories/         # Category images
│       └── placeholders/       # Fallback product images
├── src/
│   ├── admin/                  # Admin dashboard pages
│   ├── components/             # Layout, home sections, shared UI
│   ├── hooks/                  # AuthProvider, useAuth, useTranslation
│   ├── lib/                    # Supabase client and storage helpers
│   ├── pages/                  # Storefront, cart, checkout, account, orders
│   ├── services/               # Supabase and Edge Function API services
│   ├── store/                  # Zustand stores
│   └── utils/                   # Formatting, Razorpay loader, translations
├── supabase/
│   ├── functions/              # Supabase Edge Functions and shared helpers
│   └── migrations/             # SQL database migrations
├── Dockerfile                  # Production Docker image configuration
├── .dockerignore               # Docker build exclusions
├── .env.example                # Required environment variable template
├── index.html                  # Application entry HTML and favicon reference
└── vercel.json                 # Vercel SPA rewrite configuration
```

## Prerequisites

- Node.js and npm
- A Supabase project
- Docker Desktop (for containerized deployment)
- Supabase CLI (for Edge Function deployment)

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create your local environment file:

```bash
cp .env.example .env
```

Configure the Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

### 3. Start the development server

```bash
npm run dev
```

### 4. Build and preview for production

```bash
npm run build
npm run preview
```

## Database Setup

Run the SQL migrations in `supabase/migrations/` using the Supabase SQL Editor, in order:

1. `001_profiles_rls.sql` — Enables Row-Level Security on `public.profiles` and creates policies for users to access their own profiles.
2. `002_profiles_auto_create.sql` — Backfills missing profile records and installs the `on_auth_user_created` trigger through `public.handle_new_user()`.

## Supabase Edge Functions

Pricing, delivery verification, order creation, stock updates, payment verification, and administrative mutations are handled server-side by seven Supabase Edge Functions.

| Function | Purpose |
|---|---|
| `calculate-delivery` | Validates Tamil Nadu delivery locations, matches delivery zones, applies delivery charges and COD rules, and checks minimum order amounts. |
| `create-razorpay-order` | Authenticates customers, validates stock and delivery zones, creates orders and payment records, and handles COD or Razorpay order creation. |
| `verify-razorpay-payment` | Verifies Razorpay checkout signatures, updates payment and order statuses, and decrements stock. |
| `razorpay-webhook` | Verifies Razorpay webhook signatures and processes payment events. |
| `admin-update-order` | Verifies administrator permissions and updates order statuses. |
| `admin-record-cod` | Records COD payment collection. |
| `admin-adjust-stock` | Updates product variant inventory after administrator authorization. |

### Required Edge Function Secrets

Configure the following secrets in your Supabase project:

```text
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
```

These are server-side secrets. Never expose service-role keys or Razorpay secret keys in frontend code or Docker build arguments.

### Deploying Edge Functions

```bash
supabase login

supabase link --project-ref <your-project-ref>

supabase functions deploy calculate-delivery create-razorpay-order verify-razorpay-payment razorpay-webhook admin-update-order admin-record-cod admin-adjust-stock
```

## Docker Deployment

The frontend can be packaged into a Docker image and deployed independently of the development environment.

### 1. Build the Docker image

From the project root:

```bash
docker build \
  --build-arg VITE_SUPABASE_URL="https://your-project.supabase.co" \
  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key" \
  -t sr-home-care:1.0 .
```

The Vite environment variables are supplied during the image build because they are embedded into the production frontend bundle.

### 2. Run the Docker container

```bash
docker run -d \
  --name sr-home-care \
  -p 8080:80 \
  sr-home-care:1.0
```

Access the application:

```text
http://localhost:8080
```

### 3. Verify the container

```bash
docker ps
```

View application container logs:

```bash
docker logs sr-home-care
```

### 4. Update the application

Whenever the frontend source code changes, rebuild the Docker image and recreate the container.

```bash
docker build \
  --build-arg VITE_SUPABASE_URL="https://your-project.supabase.co" \
  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key" \
  -t sr-home-care:1.0 .
```

Stop and remove the previous container:

```bash
docker rm -f sr-home-care
```

Start the updated container:

```bash
docker run -d \
  --name sr-home-care \
  -p 8080:80 \
  sr-home-care:1.0
```

### 5. Export the Docker image

Save the built image as a TAR archive:

```bash
docker save -o sr-home-care.tar sr-home-care:1.0
```

This archive contains the Docker image and its layers.

### 6. Import the Docker image on another machine

Transfer `sr-home-care.tar` to the target machine and load it:

```bash
docker load -i sr-home-care.tar
```

Run the imported image:

```bash
docker run -d \
  --name sr-home-care \
  -p 8080:80 \
  sr-home-care:1.0
```

Access the application at `http://localhost:8080`.

**Note:** The Docker image contains the frontend application. Supabase PostgreSQL, Authentication, Storage, and Edge Functions remain hosted separately.

## Static Assets

Static assets are maintained inside `public/assets/`.

| Asset | Location | Purpose |
|---|---|---|
| Brand logo | `public/assets/brand/logo.png` | Header branding |
| Favicon | `public/assets/brand/favicon.png` | Browser tab icon |
| Hero image | `public/assets/hero/hero.png` | Homepage hero section |
| Home Care category | `public/assets/categories/home-care.webp` | Category card |
| Pooja Items category | `public/assets/categories/pooja-items.webp` | Category card |
| Product placeholder | `public/assets/placeholders/product-placeholder.webp` | Fallback product image |

The favicon is referenced in `index.html`:

```html
<link rel="icon" type="image/png" href="/assets/brand/favicon.png" />
```

Dynamic product images are uploaded through the admin dashboard to the Supabase Storage bucket `product-images`.

## Deployment (Vercel)

The frontend can also be deployed directly to Vercel.

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment Variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
| SPA Routing | Configured through `vercel.json` |

The `vercel.json` configuration provides SPA routing by rewriting application routes to `index.html`.

## Security Considerations

- Supabase Row-Level Security policies protect database records.
- Privileged database operations are handled through server-side Edge Functions.
- Razorpay payment signatures and webhook signatures are verified server-side.
- Supabase service-role keys and Razorpay secret keys must never be included in frontend bundles.
- Only Supabase publishable credentials should be exposed to the Vite frontend.
- Environment files containing credentials must not be committed to Git.