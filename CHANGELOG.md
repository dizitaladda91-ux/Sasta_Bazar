# Changelog

## Unreleased

- Removed cash-on-delivery checkout and restricted order creation to Stripe payments.
- Hardened refund idempotency, Stripe webhook settlement, JSON-LD output, stale-order release, RLS, and UK VAT invoices.
- Replaced the shared promotion with verified, single-use, email-bound subscriber codes.
- Moved the catalog to PostgreSQL as its only source, with zero-default inventory, sanitization, and a Cloudinary image migration command.
- Removed the external product sync and archived raw product export. The optional image migration now operates on external URLs already stored in the database.
- Hardened blog HTML sanitization and search, retained custom schema when duplicating posts, required schedule dates, and added active products to the sitemap.
- Made PostgreSQL pool creation lazy for Next.js builds, removed duplicate document metadata and blocking remote font links, and added noindex crawling guidance for blog search URLs.
- Required Redis at production API startup, made Redis rate limit increments/expiry atomic, corrected decrements, and constrained JWT verification to HS256.
- Added an atomic per-account TOTP counter check to prevent reuse of the same authenticator code for multiple sign-ins.
- Replaced the vulnerable xlsx spreadsheet parser with ExcelJS.
- Replaced guest order email query authentication with random tracking tokens for order and invoice links.
- Kept Gmail SMTP as the configured mail provider, and documented its App Password settings.
- Added Zod production environment validation for database, JWT, Stripe, Redis, cron, origins, site URL, and SMTP settings.
- Added expired revoked-token cleanup to the existing authenticated daily cron route.
- Pinned htmlparser2 to its CommonJS-exporting line to keep sanitize-html compatible with Vercel's Node runtime.
