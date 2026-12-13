# CSP nonce migration plan

The current `script-src` policy includes `unsafe-inline` because the deployed Next.js pages emit inline bootstrap scripts and Stripe Elements uses an iframe and script flow that must continue to load. Removing it before every script receives the request nonce could break rendering or payment entry.

When upgrading the CSP:

1. Confirm Next.js supports attaching a per-request nonce to scripts rendered by both the App Router and Pages Router used here.
2. Generate a cryptographically random nonce in middleware and set it in the request CSP header.
3. Verify Next.js bootstrap scripts, admin pages, client navigation, and Stripe Elements receive or tolerate the policy.
4. Roll out a report-only policy first, review violations, then remove `unsafe-inline` from `script-src` after the payment and navigation smoke checks pass.

Do not remove `unsafe-inline` until that compatibility work is complete.
