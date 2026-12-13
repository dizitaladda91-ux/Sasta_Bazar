# Changelog

## Unreleased

- Bound Stripe Checkout sessions to a 30-minute expiry and added automatic, idempotent refunds and notifications for payments on cancelled orders.
- Removed bundled sample orders, users, and subscribers; production database initialization now skips their legacy JSON imports unless explicitly enabled.
- Refund requests now require a request ID and reserve available balance under an order row lock before contacting Stripe.
- Removed the unverified percentage-off claim from the blog call-to-action.
- Restricted product HTML to an explicit tag, attribute, and URL scheme allowlist, including safe external image and link handling.
- Moved the Pages API execution duration setting into the route config Next.js reads.
- Separated 2FA secret encryption from JWT signing and recreated the environment example with placeholder values.
- Added shared per-IP and per-account rate limits to login, password recovery, and 2FA verification.
- Made invoice printing CSP-safe, allocated discounts before VAT, removed the default courier claim, and simplified invoice email wording.
- Added the Playfair Display font through `next/font` for both Next.js routers.
- Added database-backed collection/product 404 validation, collection sitemap generation, blog search noindex metadata, and the SSR migration plan.
- Blog data query failures now log context and rethrow in production so ISR can keep the last good page; development sample fallback remains.
- Blog images now use Next's optimizer only for configured hosts, and blog image hosts are checked when posts are saved.
- Blog revalidation now verifies HS256 admin tokens against the active session store so logout revokes access.
- Rewrote the architecture and deployment documentation for Next.js, Express, Supabase, Stripe, and Upstash, including the production env table.
- Added GitHub Actions checks for tests, lint, and production builds; blog pages and RSS now build without database access on a clean deployment.
- Corrected the kids festive blog's rupee pricing to GBP and added a permanent redirect from its previous slug.
- Fixed blog HTML sanitizer module placement and ensured only new-window links receive the safe rel attributes.
- Documented why the current CSP retains inline scripts and added a tested nonce migration plan.
- Added a dependency health endpoint for PostgreSQL and Redis plus structured logs that exclude raw error messages.
- Completed the CI production environment with non-secret placeholders required by runtime validation.
