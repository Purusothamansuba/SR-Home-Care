# SR HOMECARE PRODUCTS — Technical Documentation

Technical reference for the React storefront, admin dashboard, frontend services, Supabase Edge Functions, PostgreSQL database, Docker containerization, and deployment architecture.

---

## 1. Architecture Overview

The application is a client-rendered React + Vite Single Page Application (SPA) communicating with Supabase for authentication, database operations, storage, and server-side business logic.

### Architecture Components

**Frontend**
- React 19 with Vite 8.
- React Router DOM 7 for client-side routing.
- Zustand 5 for cart and language state management.
- Tailwind CSS 3 for responsive styling.
- Lucide React for icons.

**Backend**
- Supabase PostgreSQL for persistent application data.
- Supabase Authentication with Google OAuth.
- Supabase Storage for product images.
- Supabase Row-Level Security (RLS).
- Deno-based Supabase Edge Functions for privileged operations.

**Payment Processing**
- Razorpay Standard Checkout for UPI payments.
- Server-side Razorpay order creation.
- Server-side HMAC-SHA256 payment signature verification.
- Razorpay webhook verification and reconciliation.
- Cash on Delivery (COD) restricted to Kanchipuram.

**Deployment**
- Vercel for frontend hosting.
- Docker for containerized frontend deployment.
- Supabase for database, authentication, storage, and Edge Functions.

### Request Flow

1. Public reads and authenticated user operations use the browser Supabase client.
2. RLS policies enforce database access restrictions.
3. Privileged operations are routed through Supabase Edge Functions.
4. Edge Functions validate requests and perform authorized database mutations using the service-role key.
5. Razorpay handles UPI payment processing, with server-side verification and webhook reconciliation.

---

## 2. Routing & Access Control

Routes are defined in `src/App.jsx`, using React Router DOM and lazy-loaded components.

### Storefront Routes (`MainLayout`)

| Path | Component | Access |
|---|---|---|
| `/` | `Home` | Public |
| `/shop` | `Shop` | Public |
| `/category/:slug` | `Category` | Public |
| `/product/:slug` | `ProductDetails` | Public |
| `/cart` | `Cart` | Public |
| `/checkout` | `Checkout` | Public route; prompts login when necessary |
| `/login` | `Login` | Public |
| `/account` | `Account` | Protected |
| `/account/addresses` | `Addresses` | Protected |
| `/orders` | `Orders` | Protected |
| `/orders/:orderNumber` | `OrderDetails` | Protected |
| `*` | `NotFound` | Public |

### Admin Routes (`ProtectedRoute requireAdmin` + `AdminLayout`)

| Path | Component | Purpose |
|---|---|---|
| `/admin` | `AdminDashboard` | Order, revenue, product, and low-stock metrics |
| `/admin/products` | `AdminProducts` | Product, variant, and image management |
| `/admin/categories` | `AdminCategories` | Category management |
| `/admin/orders` | `AdminOrders` | Order fulfilment and COD collection |
| `/admin/inventory` | `AdminInventory` | Inventory monitoring and adjustments |
| `/admin/delivery` | `AdminDelivery` | Tamil Nadu delivery zone configuration |
| `/admin/customers` | `AdminCustomers` | Customer profile management |
| `/admin/settings` | `AdminSettings` | Supabase configuration status and Edge Function checklist |

### Route Guard (`ProtectedRoute`)

Located in `src/components/common/ProtectedRoute.jsx`.

Responsibilities:

- Displays `<LoadingSpinner fullPage />` while authentication is loading.
- Redirects unauthenticated users to `/login`.
- Preserves the requested route using `state={{ from: location.pathname }}`.
- Checks `isAdmin` when `requireAdmin` is enabled.
- Displays an unauthorized message for users without admin privileges.

Frontend route protection is not a substitute for backend authorization. Privileged operations must also validate administrator permissions server-side.

---

## 3. State Management & Context

### AuthProvider / useAuth

Location: `src/hooks/useAuth.jsx`

Subscribes to:

- `supabase.auth.getSession()`
- `supabase.auth.onAuthStateChange(...)`

During authentication initialization:

1. Retrieves the active user session.
2. Calls `authService.ensureProfile(currentUser)` to ensure a corresponding `public.profiles` record exists.
3. Calls `authService.checkIsAdmin(currentUser.id)` to check membership in `admin_users`.

Exposes:

```javascript
{
  session,
  user,
  profile,
  isAdmin,
  loading,
  isAuthenticated,
  refreshProfile,
  signInWithGoogle,
  signOut
}
```

### Cart Store (`useCartStore`)

Location: `src/store/cartStore.js`

Zustand store persisted in browser `localStorage` under:

```text
sr-homecare-cart
```

State and operations:

| Property / Method | Purpose |
|---|---|
| `items` | Cart items identified by variant ID |
| `addItem()` | Adds products while checking stock |
| `updateQuantity()` | Updates quantities within available stock |
| `removeItem()` | Removes an individual variant |
| `clearCart()` | Clears the cart |
| `getItemCount()` | Calculates total item quantity |
| `getSubtotal()` | Calculates cart subtotal |

### Language Store (`useLanguageStore`)

Location: `src/store/languageStore.js`

Persisted under:

```text
sr-homecare-language
```

Supported languages:

- English (`en`)
- Tamil (`ta`)

Operations:

- `setLanguage()`
- `toggleLanguage()`

### Translation Hook (`useTranslation`)

Location: `src/hooks/useTranslation.js`

Returns:

```javascript
{
  language,
  t,
  localize
}
```

Translation dictionaries are maintained in:

```text
src/utils/translations.js
```

The `localize()` helper uses `getLocalizedText()` from `src/utils/format.js`.

---

## 4. Frontend Client, Services & Utilities

### Supabase Client

Location: `src/lib/supabase.js`

Environment variables:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Exports:

- `supabase`
- `isSupabaseConfigured`
- `PRODUCT_IMAGES_BUCKET`
- `PRODUCT_PLACEHOLDER_PATH`
- `getProductImageUrl()`
- `testSupabaseConnection()`

The product image bucket is:

```text
product-images
```

`getProductImageUrl(storagePath)` supports:
- Local `/assets/...` paths.
- Existing HTTP/HTTPS image URLs.
- Supabase Storage public URLs.

### Service Layer (`src/services/`)

#### 4.1 authService.js

Authentication and customer profile operations.

Functions:

- `signInWithGoogle()`
- `getProfile(userId)`
- `ensureProfile(user)`
- `updateProfile(userId, updates)`
- `checkIsAdmin(userId)`
- `getAddresses(userId)`
- `saveAddress(userId, address)`
- `deleteAddress(userId, addressId)`

Address handling includes:
- Normalization of address field names.
- Tamil Nadu state enforcement.
- Default address management.

#### 4.2 productService.js

Product and category retrieval.

Functions:

- `normalizeProduct(raw)`
- `getCategories()`
- `getActiveProducts()`
- `getProductBySlug(slug)`
- `getRelatedProducts(categoryId, excludeProductId, limit)`

`normalizeProduct()`:
- Filters active variants.
- Sorts product images by primary status and display order.
- Calculates starting price.
- Identifies available variants.
- Determines the primary product image.

#### 4.3 deliveryService.js

Delivery verification and delivery-zone lookup.

Functions:

- `getActiveZones()`
- `verifyDelivery({ district, pincode, state, subtotal })`

The service invokes the `calculate-delivery` Edge Function first.

If the function fails, it can fall back to client-side delivery-zone lookup. The returned `serverVerified` property distinguishes the verification path.

#### 4.4 orderService.js

Customer order retrieval and payment operations.

Functions:

- `getCustomerOrders(userId)`
- `getOrderByNumber(userId, orderNumber)`
- `createRazorpayOrder(payload)`
- `verifyRazorpayPayment(payload)`

Authenticated Edge Function requests use `invokeAuthenticatedFunction(...)`, which:
- Validates the active authentication session.
- Retrieves the session access token.
- Passes the bearer token in the Authorization header.
- Extracts useful error messages from Edge Function responses.

#### 4.5 adminService.js

Administrative data access and operations.

Dashboard metrics:

- Order statistics.
- Revenue statistics.
- Payment statistics.
- Product counts.
- Low-stock variants (`stock <= 5`).

Management operations:

| Resource | Operations |
|---|---|
| Products | CRUD |
| Product variants | CRUD |
| Product images | CRUD and Storage uploads |
| Categories | CRUD |
| Delivery zones | CRUD |
| Orders | Read and status updates |
| Customer profiles | Read |

Privileged mutations use Edge Functions:

| Service Method | Edge Function |
|---|---|
| `updateOrderStatus()` | `admin-update-order` |
| `recordCodCollection()` | `admin-record-cod` |
| `adjustInventory()` | `admin-adjust-stock` |

### Utilities (`src/utils/`)

**format.js**
- `formatCurrency(amount)` — INR formatting.
- `getLocalizedText(language, enText, taText)` — Bilingual text selection.
- `formatDate()`
- `formatDateTime()`

**razorpay.js**
- `loadRazorpayCheckout()` dynamically loads Razorpay Standard Checkout.
- Prevents unnecessary repeated script loading.

---

## 5. Supabase Edge Functions

Location:

```text
supabase/functions/
```

Seven Edge Functions handle delivery verification, order creation, payment processing, and administrative operations.

### 5.1 Shared Modules

Location:

```text
supabase/functions/_shared/
```

#### razorpay.ts

Shared functionality:

- CORS response headers.
- `jsonResponse(body, status)`.
- `hmacSha256Hex(secret, message)`.
- `timingSafeEqualHex(a, b)`.

Cryptographic operations use the Web Crypto API.

#### admin.ts

Provides:

```typescript
requireAdmin(req)
```

Authorization flow:

1. Reads the bearer token from the request.
2. Validates the user using Supabase Authentication.
3. Checks the user's membership in `admin_users`.
4. Returns HTTP `401` for unauthenticated requests.
5. Returns HTTP `403` for unauthorized users.

### 5.2 Function Endpoints

#### 1. calculate-delivery

Location:

```text
supabase/functions/calculate-delivery/index.ts
```

**Authentication:** Public/authenticated POST endpoint.

**Input:**

```json
{
  "district": "Kanchipuram",
  "pincode": "631502",
  "state": "Tamil Nadu",
  "subtotal": 500
}
```

**Business rules:**

- Validates Tamil Nadu as the delivery state.
- Matches active delivery zones.
- Prioritizes exact PIN-code matching.
- Supports district-wide matching.
- Applies a flat ₹20 delivery charge for Kanchipuram.
- Enables COD only for eligible Kanchipuram zones.
- Checks minimum order amount.

**Response:**

Returns serviceability, delivery charge, minimum order amount, UPI availability, COD availability, and relevant validation information.

Unserviceable requests return HTTP `200` with `serviceable: false` so the frontend can display the server-provided reason.

#### 2. create-razorpay-order

Location:

```text
supabase/functions/create-razorpay-order/index.ts
```

**Authentication:** Customer JWT required.

**Input:**

```json
{
  "items": [
    {
      "variantId": "variant-uuid",
      "quantity": 2
    }
  ],
  "address": {},
  "paymentMethod": "upi"
}
```

**Processing flow:**

1. Validates the authenticated customer.
2. Validates Tamil Nadu delivery address requirements.
3. Retrieves product and variant information using the service-role client.
4. Validates product availability, price, and stock.
5. Calculates subtotal server-side.
6. Validates delivery-zone rules and minimum order amount.
7. Validates payment method eligibility.
8. Ensures the customer profile exists.
9. Creates order and order-item records.

**COD flow:**

- Creates the order.
- Creates order items.
- Creates a pending COD payment record.
- Updates stock.
- Returns the order details.

**UPI flow:**

- Creates a Razorpay order.
- Creates the application order.
- Creates order items.
- Creates a pending payment record.
- Returns the Razorpay order ID and publishable checkout key ID.

#### 3. verify-razorpay-payment

Location:

```text
supabase/functions/verify-razorpay-payment/index.ts
```

**Authentication:** Customer JWT required.

**Input:**

```json
{
  "orderId": "order-uuid",
  "razorpay_order_id": "razorpay-order-id",
  "razorpay_payment_id": "razorpay-payment-id",
  "razorpay_signature": "signature"
}
```

**Processing flow:**

1. Validates the authenticated customer.
2. Generates the expected HMAC-SHA256 signature.
3. Compares the generated signature with the submitted signature.
4. Confirms order ownership.
5. Confirms the associated payment record.
6. Updates payment status to `captured`.
7. Updates order payment status to `paid`.
8. Updates order status to `confirmed`.
9. Updates inventory.

The operation includes idempotency checks to avoid repeating already-completed payment updates.

#### 4. razorpay-webhook

Location:

```text
supabase/functions/razorpay-webhook/index.ts
```

**Authentication:** Razorpay webhook signature validation.

Validates the `x-razorpay-signature` header using `RAZORPAY_WEBHOOK_SECRET` and the raw request body.

**Supported events:**

| Event | Processing |
|---|---|
| `payment.captured` | Marks payment as captured and order as paid |
| `order.paid` | Reconciles successful payment and order status |
| `payment.failed` | Marks payment and order as failed if not already captured |

Successful payment events also trigger inventory updates.

#### 5. admin-update-order

Location:

```text
supabase/functions/admin-update-order/index.ts
```

**Authentication:** Administrator required.

**Input:**

```json
{
  "orderId": "order-uuid",
  "orderStatus": "shipped"
}
```

Allowed statuses:

- `pending`
- `confirmed`
- `processing`
- `shipped`
- `delivered`
- `cancelled`

Updates `orders.order_status` and `orders.updated_at`.

#### 6. admin-record-cod

Location:

```text
supabase/functions/admin-record-cod/index.ts
```

**Authentication:** Administrator required.

**Input:**

```json
{
  "orderId": "order-uuid"
}
```

Verifies that the order uses COD before updating:

```text
orders.payment_status = paid
payments.status = collected
```

The operation is idempotent.

#### 7. admin-adjust-stock

Location:

```text
supabase/functions/admin-adjust-stock/index.ts
```

**Authentication:** Administrator required.

**Input:**

```json
{
  "variantId": "variant-uuid",
  "newStock": 50,
  "reason": "Inventory restocking"
}
```

Validates that stock is a non-negative integer before updating the corresponding product variant.

---

## 6. Database Schema & Migrations

Database tables are maintained under the Supabase `public` schema.

### 6.1 Tables

| Table | Purpose |
|---|---|
| `profiles` | Customer profile information |
| `admin_users` | Administrator membership and roles |
| `addresses` | Customer delivery addresses |
| `categories` | Product categories and bilingual descriptions |
| `products` | Product information and classification |
| `product_variants` | Product sizes, prices, SKUs, and stock |
| `product_images` | Product image metadata and ordering |
| `delivery_zones` | Delivery charges and serviceability rules |
| `orders` | Customer orders and delivery information |
| `order_items` | Individual products within orders |
| `payments` | Payment gateway and collection records |

### 6.2 Important Constraints

**profiles**
- `id` is the primary key and references `auth.users.id`.
- Stores customer name, email, and phone.

**admin_users**
- `user_id` references `auth.users.id`.
- Stores administrator membership and role.

**addresses**
- `user_id` references `profiles.id`.
- PIN codes must contain six digits.
- State is restricted to Tamil Nadu by application validation.

**categories**
- Stores English and Tamil category names.
- `slug` must be unique.

**products**
- References `categories.id`.
- Supports manufactured, imported, resold, and unconfirmed source types.
- Supports active and featured flags.

**product_variants**
- References `products.id`.
- Contains variant names, SKU, price, and stock.
- Price and stock must be non-negative.

**product_images**
- References `products.id`.
- Stores image paths and bilingual alt text.
- Supports primary-image selection and display ordering.

**delivery_zones**
- Stores district, PIN code, delivery charge, and minimum order amount.
- Supports COD and UPI availability flags.

**orders**
- References customer profiles and delivery addresses.
- Stores customer information and delivery details.
- Tracks subtotal, delivery charge, total, payment method, payment status, and order status.

**order_items**
- References orders and products.
- Stores product and variant snapshots, quantity, unit price, and line total.

**payments**
- References orders.
- Stores gateway, transaction IDs, amount, payment method, and status.

### 6.3 Row-Level Security

The provided migrations establish RLS policies for `public.profiles`.

The profile policies support:
- Selecting the authenticated user's own profile.
- Inserting the authenticated user's own profile.
- Updating the authenticated user's own profile.

Privileged operations use Edge Functions and service-role access after authorization.

RLS must also be independently verified for every other table and Storage bucket. The two documented profile migrations alone do not establish complete database-wide RLS coverage.

### 6.4 Migrations

Location:

```text
supabase/migrations/
```

**001_profiles_rls.sql**

- Enables RLS on `public.profiles`.
- Creates `profiles_select_own`.
- Creates `profiles_insert_own`.
- Creates `profiles_update_own`.

**002_profiles_auto_create.sql**

- Backfills missing profile records from `auth.users`.
- Creates `public.handle_new_user()`.
- Installs the `on_auth_user_created` trigger.

The trigger automatically creates a profile when a new user registers.

---

## 7. Static Assets & Branding

Location:

```text
public/assets/
```

### Asset Structure

```text
public/
└── assets/
    ├── brand/
    │   ├── logo.png
    │   └── favicon.png
    ├── hero/
    │   └── hero.png
    ├── categories/
    │   ├── home-care.webp
    │   └── pooja-items.webp
    └── placeholders/
        └── product-placeholder.webp
```

### Favicon Configuration

The favicon is configured in the project root `index.html`:

```html
<link rel="icon" type="image/png" href="/assets/brand/favicon.png" />
```

### Vite Static Asset Handling

Vite copies the contents of `public/` directly into the production `dist/` directory during the build process.

For example:

```text
public/assets/brand/favicon.png
              |
              | npm run build
              v
dist/assets/brand/favicon.png
```

Static assets are served from the application root.

### Product Images

Dynamic product images are uploaded through the admin dashboard to the Supabase Storage bucket:

```text
product-images
```

The frontend resolves public image URLs through `getProductImageUrl()`.

---

## 8. Build & Hosting Configuration

### 8.1 Vite Configuration

Location:

```text
vite.config.js
```

Responsibilities include:
- React plugin configuration.
- Production build optimization.
- Vendor bundle splitting.
- Development server configuration.

The documented vendor chunks include:

| Chunk | Contents |
|---|---|
| `supabase` | Supabase client libraries |
| `icons` | Lucide React |
| `vendor` | React-related dependencies |

### 8.2 Vercel Configuration

Location:

```text
vercel.json
```

Vercel deployment settings:

| Setting | Value |
|---|---|
| Framework | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |

SPA routing is handled through a rewrite:

```text
/(.*) → /index.html
```

Frontend environment variables:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

### 8.3 Docker Configuration

The Docker deployment packages the production frontend into a container image.

Important files:

| File | Purpose |
|---|---|
| `Dockerfile` | Defines image build and runtime configuration |
| `.dockerignore` | Excludes unnecessary files from the Docker build context |
| `index.html` | Application entry point |
| `public/` | Static assets |
| `dist/` | Production frontend build output |

### 8.4 Docker Build

Build the image from the project root:

```bash
docker build \
  --build-arg VITE_SUPABASE_URL="https://your-project.supabase.co" \
  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key" \
  -t sr-home-care:1.0 .
```

The Vite environment variables are supplied during the build because Vite embeds them into the frontend production bundle.

### 8.5 Docker Run

Start the container:

```bash
docker run -d \
  --name sr-home-care \
  -p 8080:80 \
  sr-home-care:1.0
```

Application URL:

```text
http://localhost:8080
```

The port mapping connects host port `8080` to container port `80`.

### 8.6 Container Management

| Command | Description |
|---|---|
| `docker ps` | Lists running containers |
| `docker ps -a` | Lists all containers |
| `docker images` | Lists available images |
| `docker logs sr-home-care` | Displays container logs |
| `docker logs -f sr-home-care` | Follows container logs |
| `docker stop sr-home-care` | Stops the container |
| `docker start sr-home-care` | Starts an existing container |
| `docker restart sr-home-care` | Restarts the container |
| `docker rm -f sr-home-care` | Force-removes the container |
| `docker inspect sr-home-care` | Displays container configuration |

### 8.7 Updating the Application

Docker images are snapshots of the application at build time.

Source code changes do not automatically update an existing image or container.

The update process is:

1. Modify the frontend source code.
2. Rebuild the Docker image.
3. Stop and remove the previous container.
4. Start a new container using the updated image.

Example:

```bash
docker build \
  --build-arg VITE_SUPABASE_URL="https://your-project.supabase.co" \
  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key" \
  -t sr-home-care:1.0 .
```

Remove the previous container:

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

### 8.8 Docker Image Export

Export the built image into a TAR archive:

```bash
docker save -o sr-home-care.tar sr-home-care:1.0
```

This saves the Docker image, including its layers and metadata.

Check the archive:

```bash
ls -lh sr-home-care.tar
```

### 8.9 Docker Image Import

On another machine with Docker installed:

```bash
docker load -i sr-home-care.tar
```

Verify the imported image:

```bash
docker images
```

Run the imported image:

```bash
docker run -d \
  --name sr-home-care \
  -p 8080:80 \
  sr-home-care:1.0
```

The application becomes accessible at:

```text
http://localhost:8080
```

**Important:** Exporting the Docker image does not export the Supabase database, Storage files, authentication users, or Edge Functions. Those remain hosted independently.

---

## 9. Environment Variables & Security

### Frontend Variables

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

These variables are embedded in the Vite frontend during the production build.

The Supabase publishable key is intended for frontend use. Database access must still be protected through RLS and server-side authorization.

### Edge Function Secrets

The following secrets must be configured in the Supabase project:

```text
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
```

### Security Requirements

- Never expose the Supabase service-role key in frontend code.
- Never expose Razorpay secret keys in frontend code.
- Never commit `.env` files containing credentials.
- Keep privileged database operations inside authorized server-side functions.
- Validate customer ownership before exposing order information.
- Verify Razorpay payment and webhook signatures server-side.
- Maintain appropriate RLS policies for customer-owned records.
- Restrict administrator operations through server-side authorization.

Docker build arguments used for Vite configuration should contain only frontend-safe values. Do not pass server-side secrets as frontend build arguments.

---

## 10. Deployment Architecture Summary

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | React 19 | User interface |
| Build System | Vite 8 | Frontend bundling |
| Styling | Tailwind CSS 3 | Responsive UI |
| Routing | React Router DOM 7 | Application navigation |
| State | Zustand 5 | Cart and language state |
| Authentication | Supabase Auth | Google OAuth and sessions |
| Database | Supabase PostgreSQL | Persistent application data |
| Database Security | Supabase RLS | Row-level access control |
| Backend | Supabase Edge Functions | Business logic and privileged operations |
| Storage | Supabase Storage | Product images |
| Payments | Razorpay | UPI payment processing |
| Containerization | Docker | Frontend packaging and portability |
| Hosting | Vercel / Docker | Frontend deployment |

### Overall Deployment Flow

```text
                 FRONTEND SOURCE CODE
                          |
                          v
                    VITE BUILD
                          |
                          v
                     DIST FOLDER
                          |
                  +-------+-------+
                  |               |
                  v               v
               VERCEL           DOCKER
                  |               |
                  |               v
                  |          DOCKER IMAGE
                  |               |
                  |               v
                  |         DOCKER CONTAINER
                  |               |
                  +-------+-------+
                          |
                          v
                    REACT FRONTEND
                          |
                          v
                    SUPABASE APIs
                          |
             +------------+------------+
             |            |            |
             v            v            v
          DATABASE     AUTHENTICATION  STORAGE
             |
             v
       SUPABASE EDGE FUNCTIONS
             |
             v
           RAZORPAY
```

Vercel and Docker are alternative frontend deployment methods. Supabase remains the shared backend infrastructure in both cases.

---