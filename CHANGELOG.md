# Changelog

## Unreleased

- Bound Stripe Checkout sessions to a 30-minute expiry and added automatic, idempotent refunds and notifications for payments on cancelled orders.
- Removed bundled sample orders, users, and subscribers; production database initialization now skips their legacy JSON imports unless explicitly enabled.
