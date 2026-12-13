# SASTA BAZAAR

Sasta Bazaar is a database-managed UK ethnic fashion store. Product, inventory, customer, order, and blog data live in PostgreSQL. The store does not connect to Shopify and does not use Resend.

## Architecture

- **Next.js 15** serves the storefront using both the App Router and Pages Router.
- **Express** runs inside `pages/api/[[...path]].js` for `/api/*` endpoints.
- **Supabase PostgreSQL** is the source of truth. The app uses `pg` for catalog, accounts, orders, coupons, and admin data.
- **Stripe Checkout** accepts card payments in GBP. Fulfillment starts after a signed Stripe webhook confirms payment.
- **Upstash Redis** stores shared rate limits, carts, and sessions in production.
- **Gmail SMTP** (or another SMTP service) sends order and account email.
- **Vercel** hosts the Next.js application and scheduled order cleanup.

## Database setup

Create a Supabase project and copy `.env.example` to `.env`.

For Vercel, set `DATABASE_URL` to the Supabase **Transaction pooler** connection string on port **6543**. The `pg` queries in this app use unnamed statements and work with transaction pooling without prepared statements. Use the direct connection on port **5432** only for local scripts and migrations when needed; do not use it for Vercel request traffic. Keep database credentials server-only.

To run locally, configure the required variables below and initialize the schema:

```powershell
npm run db:init
npm run dev
```

Production `db:init` skips legacy JSON orders, users, and subscribers. To explicitly import those files in a controlled environment, set `ALLOW_LEGACY_IMPORT=true`. The bundled files are empty by default. Back up Supabase before applying a migration to a live database.

Products, variants, inventory, and catalog images are managed in the admin dashboard and stored in PostgreSQL. There is no Shopify product sync or Shopify API connection.

## Required production environment

Set these in Vercel Project Settings and redeploy after changing them. Use test keys for a test deployment and live keys for the live store.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Supabase PostgreSQL connection. Use the transaction pooler on port 6543 in Vercel. |
| `JWT_SECRET` | Signs authentication tokens; use at least 32 random characters. |
| `TWO_FACTOR_ENCRYPTION_KEY` | Separate encryption key for saved authenticator secrets; use at least 32 random characters. |
| `STRIPE_SECRET_KEY` | Stripe server key (`sk_test_...`, `sk_live_...`, or a restricted `rk_test_...` / `rk_live_...` key with the permissions this app needs). |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the Stripe webhook endpoint (`whsec_...`). |
| `STRIPE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe browser key (`pk_test_...` or `pk_live_...`). |
| `NEXT_PUBLIC_SITE_URL` | Public HTTPS storefront origin. |
| `ALLOWED_ORIGINS` | Comma-separated HTTPS origins allowed to call the API. |
| `CRON_SECRET` | At least 32 random characters; authorizes scheduled order cleanup. |
| `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` **or** `REDIS_URL` | Shared production Redis for rate limits, carts, and sessions. Set both Upstash REST values together. |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` | SMTP host, mailbox username, and mailbox password or app password. |

Optional settings include `SMTP_PORT`, `EMAIL_FROM`, `ORDER_ALERT_EMAIL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, Cloudinary credentials, Supabase Storage credentials for blog image uploads, and invoice seller details. `STORE_VAT_ENABLED` is false by default; VAT number and rate remain disabled unless deliberately enabled.

Changing or losing `TWO_FACTOR_ENCRYPTION_KEY` makes existing encrypted authenticator secrets unreadable. For a planned key rotation, first decrypt and re-encrypt every stored secret; otherwise users need to disable and enroll 2FA again.

## Run and administer the store

```powershell
npm run dev
```

- Storefront: <http://localhost:3000>
- Admin: <http://localhost:3000/admin>
- Order tracking: <http://localhost:3000/track-order>
- API: <http://localhost:3000/api/products>

Create the first admin account with the configured bootstrap credentials:

```powershell
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_PASSWORD="use-a-unique-password"
npm run admin:create
```

The app uses an httpOnly `sb_token` cookie. Customer order history requires authentication. Guest tracking and invoice links use a random tracking token; customer email addresses are not used as authorization query parameters.

## Stripe setup

In the Stripe Dashboard, create a webhook endpoint at `https://<your-domain>/api/webhooks/stripe` and subscribe to:

- `checkout.session.completed`
- `checkout.session.expired`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `payment_intent.canceled`
- `charge.refunded`

Copy the endpoint signing secret into `STRIPE_WEBHOOK_SECRET`. Checkout sessions expire after 30 minutes. The daily Vercel Cron task releases stale reservations after expiring their Checkout Session and checking the PaymentIntent. Late successful payments on cancelled orders are automatically refunded.

For local webhook testing, run the app, then use the Stripe CLI:

```powershell
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Use Stripe test keys and a test card such as `4242 4242 4242 4242`. Never test refunds with live payment data. Admin refunds require a request ID and are reserved against the remaining order balance before Stripe is called.

## Email setup

For Gmail, enable 2-Step Verification and create an App Password. Set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER`, `SMTP_PASS`, and optionally `EMAIL_FROM`. Configure SPF and DKIM for a custom sending domain.

## Checks

```powershell
npm test
npx next build
```
