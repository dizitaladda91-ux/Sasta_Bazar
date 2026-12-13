# Changelog

## Unreleased

- Removed cash-on-delivery checkout and restricted order creation to Stripe payments.
- Hardened refund idempotency, Stripe webhook settlement, JSON-LD output, stale-order release, RLS, and UK VAT invoices.
- Replaced the shared promotion with verified, single-use, email-bound subscriber codes.
- Began moving the catalog to PostgreSQL as its only source, with Shopify upserts, zero-default inventory, sanitization, and a Cloudinary image migration command.
