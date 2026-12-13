# Changelog

## Unreleased

- Removed cash-on-delivery checkout and restricted order creation to Stripe payments.
- Hardened refund idempotency, Stripe webhook settlement, JSON-LD output, stale-order release, RLS, and UK VAT invoices.
- Replaced the shared promotion with verified, single-use, email-bound subscriber codes.
- Began moving the catalog to PostgreSQL as its only source, with Shopify upserts, zero-default inventory, sanitization, and a Cloudinary image migration command.
- Hardened blog HTML sanitization and search, retained custom schema when duplicating posts, required schedule dates, and added active products to the sitemap.
- Made PostgreSQL pool creation lazy for Next.js builds, removed duplicate document metadata and blocking remote font links, and added noindex crawling guidance for blog search URLs.
- Required Redis at production API startup, made Redis rate limit increments/expiry atomic, corrected decrements, and constrained JWT verification to HS256.
- Added an atomic per-account TOTP counter check to prevent reuse of the same authenticator code for multiple sign-ins.
- Replaced the vulnerable xlsx spreadsheet parser with ExcelJS and added Resend API email delivery with SMTP retained as a development fallback.
- Replaced guest order email query authentication with random tracking tokens for order and invoice links.
- Removed the Gmail-specific SMTP fallback; production email now uses Resend, with generic SMTP available for development.
- Added Zod production environment validation for database, JWT, Stripe, Redis, cron, origins, site URL, and email provider settings.
- Added expired revoked-token cleanup to the existing authenticated daily cron route.
