# SR HOMECARE PRODUCTS — Code Documentation

Technical reference for the React storefront, admin dashboard, service layer, Supabase Edge Functions, and PostgreSQL schema.

---

## 1. Architecture Overview

The application is a client-rendered React + Vite SPA communicating directly with Supabase:
- **Public / Authenticated reads & user-owned writes** use the browser Supabase client (`src/lib/supabase.js`) with Row-Level Security (RLS).
- **Privileged writes & payment/delivery authority** run inside Deno-based Supabase Edge Functions (`supabase/functions/`) using `SUPABASE_SERVICE_ROLE_KEY`.
- **Payments** use Razorpay Standard Checkout in the browser (`src/utils/razorpay.js`) paired with server-side order creation (`create-razorpay-order`), client signature verification (`verify-razorpay-payment`), and asynchronous webhook reconciliation (`razorpay-webhook`).

---

## 2. Routing & Access Control

Defined in [src/App.jsx](src/App.jsx) using `React.lazy` for authenticated and admin routes.

### Storefront Routes (`MainLayout`)
| Path | Component | Access |
|---|---|---|
| `/` | `Home` | Public |
| `/shop` | `Shop` | Public |
| `/category/:slug` | `Category` | Public |
| `/product/:slug` | `ProductDetails` | Public |
| `/cart` | `Cart` | Public |
| `/checkout` | `Checkout` | Public route; prompts login inside page if unauthenticated |
| `/login` | `Login` | Public |
| `/account` | `Account` | `ProtectedRoute` |
| `/account/addresses` | `Addresses` | `ProtectedRoute` |
| `/orders` | `Orders` | `ProtectedRoute` |
| `/orders/:orderNumber` | `OrderDetails` | `ProtectedRoute` |
| `*` | `NotFound` | Public |

### Admin Routes (`ProtectedRoute requireAdmin` + `AdminLayout`)
| Path | Component | Purpose |
|---|---|---|
| `/admin` | `AdminDashboard` | Live order, revenue, product, and low-stock metrics |
| `/admin/products` | `AdminProducts` | Products, variants, and `product-images` uploads |
| `/admin/categories` | `AdminCategories` | Category management |
| `/admin/orders` | `AdminOrders` | Fulfilment status updates and COD payment collection |
| `/admin/inventory` | `AdminInventory` | Variant stock display and adjustments |
| `/admin/delivery` | `AdminDelivery` | Tamil Nadu delivery zone rules |
| `/admin/customers` | `AdminCustomers` | Customer profile listing |
| `/admin/settings` | `AdminSettings` | Supabase env status and backend Edge Function checklist |

### Route Guard (`ProtectedRoute`)
Located in [src/components/common/ProtectedRoute.jsx](src/components/common/ProtectedRoute.jsx):
- Shows `<LoadingSpinner fullPage />` while `useAuth().loading` is `true`.
- Redirects unauthenticated users to `/login` with `state={{ from: location.pathname }}`.
- When `requireAdmin` is `true` and `isAdmin` is `false`, renders an unauthorized message with a link back to `/`.

---

## 3. State Management & Context

### `AuthProvider` / `useAuth` ([src/hooks/useAuth.jsx](src/hooks/useAuth.jsx))
Subscribes to `supabase.auth.getSession()` and `supabase.auth.onAuthStateChange(...)`. On sign-in or session load, calls:
- `authService.ensureProfile(currentUser)` — creates a `public.profiles` row if missing.
- `authService.checkIsAdmin(currentUser.id)` — queries `admin_users` for `user_id`.

Exposes `{ session, user, profile, isAdmin, loading, isAuthenticated, refreshProfile, signInWithGoogle, signOut }`.

### `useCartStore` ([src/store/cartStore.js](src/store/cartStore.js))
Zustand store persisted to `localStorage` under key `sr-homecare-cart`:
- `items`: array of cart items keyed by `variantId`.
- `addItem(item, quantity = 1)`: rejects invalid variants or `stock <= 0`, clamps quantity to `item.stock`, returns `{ ok, quantity | reason }`.
- `updateQuantity(variantId, quantity)`: removes item if `quantity <= 0`, otherwise clamps between `1` and `stock`.
- `removeItem(variantId)`, `clearCart()`, `getItemCount()`, `getSubtotal()`.

### `useLanguageStore` & `useTranslation`
- [src/store/languageStore.js](src/store/languageStore.js): Zustand store persisted under `sr-homecare-language` (`'en'` or `'ta'`), exposing `language`, `setLanguage`, `toggleLanguage`.
- [src/hooks/useTranslation.js](src/hooks/useTranslation.js): Returns `{ language, t, localize }` where `t` is the dictionary from `src/utils/translations.js` and `localize(enText, taText)` wraps `getLocalizedText` from `src/utils/format.js`.

---

## 4. Frontend Client, Services & Utilities

### Supabase Client ([src/lib/supabase.js](src/lib/supabase.js))
- Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Exports `supabase`, `isSupabaseConfigured`, `PRODUCT_IMAGES_BUCKET` (`'product-images'`), `PRODUCT_PLACEHOLDER_PATH` (`'/assets/placeholders/product-placeholder.webp'`).
- `getProductImageUrl(storagePath)`: passes through `/assets/...` and `http(s)://` URLs, or resolves public Storage URLs from `product-images`.
- `testSupabaseConnection()`: performs a basic `categories` query check.

### Services (`src/services/`)
- **[authService.js](src/services/authService.js)**
  - `signInWithGoogle()`: triggers Supabase Google OAuth with `redirectTo: window.location.origin`.
  - `getProfile(userId)`, `ensureProfile(user)`, `updateProfile(userId, updates)`.
  - `checkIsAdmin(userId)`: checks `admin_users` (defaults to `false` on error).
  - `getAddresses(userId)`, `saveAddress(userId, address)` (normalizes `address_line_1`/`address_line_2` to `address_line1`/`address_line2`, enforces `state: 'Tamil Nadu'`, resets other `is_default` flags when `is_default` is `true`), `deleteAddress(userId, addressId)`.
- **[productService.js](src/services/productService.js)**
  - `normalizeProduct(raw)`: filters active variants, sorts `product_images` (`is_primary` first, then `display_order`), computes `startingPrice`, `availableVariants`, `primaryImage`, and `hasAvailableVariant`.
  - `getCategories()`, `getActiveProducts({ featuredOnly, categorySlug, limit })`, `getProductBySlug(slug)`, `getRelatedProducts(categoryId, excludeProductId, limit)`.
- **[deliveryService.js](src/services/deliveryService.js)**
  - `getActiveZones()`: loads active `delivery_zones` rows.
  - `verifyDelivery({ district, pincode, state, subtotal })`: invokes `calculate-delivery` first (returning `serverVerified: true`); falls back to client-side `delivery_zones` lookup (`serverVerified: false`) if the Edge Function fails.
- **[orderService.js](src/services/orderService.js)**
  - `getCustomerOrders(userId)` and `getOrderByNumber(userId, orderNumber)`.
  - `createRazorpayOrder(payload)` and `verifyRazorpayPayment(payload)` via `invokeAuthenticatedFunction(...)`, which verifies an active `session.access_token`, passes `Authorization: Bearer <token>`, and extracts JSON `{ error }` messages from `FunctionsHttpError.context`.
- **[adminService.js](src/services/adminService.js)**
  - `getDashboardMetrics()`: aggregates `orders`, `payments` (`captured`/`paid`/`collected`), `products`, and low-stock `product_variants` (`stock <= 5`).
  - CRUD helpers for `products`, `product_variants`, `product_images` (including Storage upload/delete), `categories`, `delivery_zones`, and read helpers for `orders` and `profiles`.
  - Protected mutations: `updateOrderStatus(orderId, orderStatus)` → `admin-update-order`; `recordCodCollection(orderId)` → `admin-record-cod`; `adjustInventory(variantId, newStock, reason)` → `admin-adjust-stock`.

### Utilities (`src/utils/`)
- [src/utils/format.js](src/utils/format.js): `formatCurrency(amount)` (INR), `getLocalizedText(language, enText, taText)`, `formatDate`, `formatDateTime`.
- [src/utils/razorpay.js](src/utils/razorpay.js): `loadRazorpayCheckout()` dynamically loads `https://checkout.razorpay.com/v1/checkout.js` once.

---

## 5. Supabase Edge Functions (`supabase/functions/`)

### Shared Modules (`supabase/functions/_shared/`)
- **[razorpay.ts](supabase/functions/_shared/razorpay.ts)**:
  - `corsHeaders` (`Access-Control-Allow-Origin: *`, `Access-Control-Allow-Headers: authorization, x-client-info, apikey, content-type, x-razorpay-signature`).
  - `jsonResponse(body, status = 200)`.
  - `hmacSha256Hex(secret, message)` & `timingSafeEqualHex(a, b)` using Web Crypto `crypto.subtle`.
- **[admin.ts](supabase/functions/_shared/admin.ts)**:
  - `requireAdmin(req)`: validates `Authorization` bearer token via `supabase.auth.getUser()`, then checks `admin_users.user_id` with `serviceRoleKey`. Returns `401` if unauthenticated or `403` if not in `admin_users`.

### Function Endpoints

#### 1. `calculate-delivery` ([index.ts](supabase/functions/calculate-delivery/index.ts))
- **Auth:** Public/authenticated `POST`.
- **Input:** `{ district, pincode, state, subtotal }`.
- **Rules:**
  - Enforces `state === 'Tamil Nadu'` (case-insensitive).
  - Matches active `delivery_zones` by exact `pincode` first, then district-wide (`!z.pincode && district`), then any matching `district`.
  - Kanchipuram (`cleanDistrict === 'kanchipuram'`) uses flat `deliveryCharge = 20` and enables COD if `matchedZone.cod_allowed !== false`; all other districts use `matchedZone.delivery_charge` and `codAvailable = false`.
- **Output (`200`):** `{ serviceable, reason?, zoneId?, district?, deliveryCharge, minOrderAmount, meetsMinOrder?, upiAvailable, codAvailable, totalAmount? }`. Returns HTTP `200` with `serviceable: false` for unserviceable inputs so the frontend displays the authoritative server reason instead of falling back.

#### 2. `create-razorpay-order` ([index.ts](supabase/functions/create-razorpay-order/index.ts))
- **Auth:** Customer JWT required (`401` if missing).
- **Input:** `{ items: [{ variantId, quantity }], address, paymentMethod: 'upi' | 'cod' }`.
- **Flow:**
  1. Validates Tamil Nadu state and required address fields (`full_name`, `phone`, `address_line_1`, `district`, `pincode`).
  2. Queries `product_variants` + `products` via `serviceRoleKey`; validates active flags, positive numeric price, and available stock; computes `subtotal` server-side.
  3. Validates `delivery_zones`, minimum order amount, and `upi_allowed`/`cod_allowed` (COD restricted to Kanchipuram).
  4. Upserts `public.profiles` (`onConflict: 'id', ignoreDuplicates: true`) to satisfy `orders_user_id_fkey`.
  5. **COD flow:** inserts `orders` (`payment_method: 'cod'`, `payment_status: 'pending'`, `order_status: 'confirmed'`), `order_items`, `payments` (`status: 'pending'`, `gateway: 'cod'`), decrements variant `stock`, and returns `{ mode: 'cod', orderId, orderNumber, total }`.
  6. **Razorpay UPI flow:** creates Razorpay order (`amount` in paise, `INR`), inserts `orders` (`payment_method: 'upi'`, `payment_status: 'pending'`, `order_status: 'pending'`), `order_items`, `payments` (`status: 'pending'`, `gateway: 'razorpay'`, `gateway_order_id`), and returns `{ mode: 'razorpay', orderId, orderNumber, razorpayOrderId, razorpayKeyId, amount, currency, total }`.

#### 3. `verify-razorpay-payment` ([index.ts](supabase/functions/verify-razorpay-payment/index.ts))
- **Auth:** Customer JWT required (`401` if missing).
- **Input:** `{ orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }`.
- **Flow:**
  - Verifies `hmacSha256Hex(RAZORPAY_KEY_SECRET, "${razorpay_order_id}|${razorpay_payment_id}")` with `timingSafeEqualHex`.
  - Confirms `orders` ownership (`user_id = user.id`) and matching `payments` row.
  - Idempotent if `payment.status === 'captured'` or `order.payment_status === 'paid'`.
  - Updates `payments` (`status: 'captured'`, `gateway_payment_id`) and `orders` (`payment_status: 'paid'`, `order_status: 'confirmed'`), then decrements `product_variants.stock`.

#### 4. `razorpay-webhook` ([index.ts](supabase/functions/razorpay-webhook/index.ts))
- **Auth:** `x-razorpay-signature` HMAC-SHA256 verification against `RAZORPAY_WEBHOOK_SECRET` on the raw request body.
- **Events handled:**
  - `payment.captured` / `order.paid`: idempotently marks `payments.status = 'captured'`, `orders.payment_status = 'paid'`, `orders.order_status = 'confirmed'`, and decrements `product_variants.stock`.
  - `payment.failed`: if not already `captured`, marks `payments.status = 'failed'` and `orders.payment_status = 'failed'`.

#### 5. `admin-update-order` ([index.ts](supabase/functions/admin-update-order/index.ts))
- **Auth:** `requireAdmin(req)` (`admin_users`).
- **Input:** `{ orderId, orderStatus }`.
- **Allowed statuses:** `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`.
- **Action:** Updates `orders.order_status` and `orders.updated_at`.

#### 6. `admin-record-cod` ([index.ts](supabase/functions/admin-record-cod/index.ts))
- **Auth:** `requireAdmin(req)` (`admin_users`).
- **Input:** `{ orderId }`.
- **Action:** Verifies `order.payment_method === 'cod'`; idempotently updates `orders.payment_status = 'paid'` and `payments.status = 'collected'` (with `updated_at`).

#### 7. `admin-adjust-stock` ([index.ts](supabase/functions/admin-adjust-stock/index.ts))
- **Auth:** `requireAdmin(req)` (`admin_users`).
- **Input:** `{ variantId, newStock, reason? }`.
- **Action:** Validates `newStock` is a non-negative integer and updates `product_variants.stock` and `product_variants.updated_at`.

---

## 6. Database Schema & Migrations

### Tables & Key Constraints (`public.*`)
| Table | Key Columns & Constraints |
|---|---|
| `profiles` | `id` (PK, FK → `auth.users.id`), `full_name` (NOT NULL), `email`, `phone`, `created_at`, `updated_at` |
| `admin_users` | `user_id` (PK, FK → `auth.users.id`), `role` (`'admin'`) |
| `addresses` | `id`, `user_id` (FK → `profiles.id`), `full_name`, `phone`, `address_line1` (NOT NULL), `address_line2`, `area`, `city`, `district`, `state` (`'Tamil Nadu'`), `pincode` (`^[0-9]{6}$`), `is_default` |
| `categories` | `id`, `name_en`, `name_ta`, `slug` (UNIQUE), `description_en`, `description_ta`, `image_url`, `is_active`, `display_order` |
| `products` | `id`, `category_id` (FK → `categories.id`), `name_en`, `name_ta`, `slug` (UNIQUE), `source_type` (`manufactured`/`imported`/`resold`/`to_be_confirmed`), `brand`, `is_active`, `is_featured`, `display_order` |
| `product_variants` | `id`, `product_id` (FK → `products.id`), `variant_name_en`, `variant_name_ta`, `sku` (UNIQUE), `price >= 0`, `stock >= 0`, `is_active`, `updated_at` |
| `product_images` | `id`, `product_id` (FK → `products.id`), `image_path`, `alt_text_en`, `alt_text_ta`, `is_primary`, `display_order` |
| `delivery_zones` | `id`, `district`, `pincode`, `delivery_charge >= 0`, `min_order_amount >= 0`, `cod_allowed`, `upi_allowed`, `is_active` |
| `orders` | `id`, `order_number` (UNIQUE), `user_id` (FK → `profiles.id`), `address_id` (FK → `addresses.id`), `customer_name`, `customer_phone`, `delivery_address` (jsonb), `delivery_district`, `delivery_pincode`, `subtotal`, `delivery_charge`, `total`, `payment_method` (`upi`/`cod`), `payment_status` (`pending`/`paid`/`failed`/`refunded`), `order_status` (`pending`/`confirmed`/`processing`/`shipped`/`delivered`/`cancelled`), `delivery_zone_id` |
| `order_items` | `id`, `order_id` (FK → `orders.id`), `product_id`, `variant_id`, `product_name_en`, `product_name_ta`, `variant_name_en`, `quantity > 0`, `unit_price >= 0`, `line_total` |
| `payments` | `id`, `order_id` (FK → `orders.id`), `gateway`, `gateway_order_id` (UNIQUE), `gateway_payment_id` (UNIQUE), `amount >= 0`, `method` (`upi`/`cod`), `status` (`pending`/`authorized`/`captured`/`failed`/`refunded`/`collected`) |

### Migrations (`supabase/migrations/`)
- **[001_profiles_rls.sql](supabase/migrations/001_profiles_rls.sql)**: Enables RLS on `public.profiles` and creates own-row `SELECT`, `INSERT`, and `UPDATE` policies for `authenticated`.
- **[002_profiles_auto_create.sql](supabase/migrations/002_profiles_auto_create.sql)**: Backfills missing `public.profiles` rows from `auth.users` and attaches `on_auth_user_created` (`public.handle_new_user()`) on `auth.users`.

---

## 7. Build & Hosting Configuration

- **[vite.config.js](vite.config.js)**: Splits vendor bundles into `supabase`, `icons` (`lucide-react`), and `vendor` (`react*`) chunks; allows `.loca.lt` dev tunnel hosts.
- **[vercel.json](vercel.json)**: Rewrites all paths (`/(.*)`) to `/index.html` for client-side routing.
