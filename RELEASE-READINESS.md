# Founders & Footsteps — Integrated Release Candidate

## Purpose and business rules

This package consolidates the requested platform work: marketplace-first launch, a single admin-operated seller, group/division launch controls, secure customer accounts, email OTP, Paystack checkout, inventory reservation, order lifecycle/tracking, database-backed admin CMS, Ghana-focused brand assets, truthful public content, and production deployment preparation.

**Seller model:** Founders & Footsteps is the only seller. The administrator manages every product, price, image, stock quantity, order and fulfilment action. There is no vendor registration, seller dashboard, seller commission or multi-vendor functionality.

**Data preservation:** the supplied Neon schema and existing customer/content data must be preserved. The included migration is additive. Do not use `drizzle-kit push` against production and do not drop, truncate or recreate existing tables.

## What is included in this source candidate

- HMAC-signed, HttpOnly session cookies; server-side account/role revalidation; session-version invalidation.
- Email OTP generation using cryptographically secure randomness, HMAC-hashed stored codes, expiry, attempt limits and one-time use.
- Email delivery adapters for Brevo, Resend and SMTP/Gmail App Password. The company does not need to own a domain to build/test the OTP logic, but the chosen provider must permit the sender identity used.
- Same-origin checks and request throttling on sensitive routes; admin authorization on inventory, CMS, receipts, refunds, shipment administration and media-upload URL creation.
- Marketplace checkout using the administrator-managed CMS catalogue as the authoritative source for product identity, price and stock.
- Server-side checkout calculation, 15-minute stock holds, Paystack initialization and direct transaction verification, webhook signature verification, idempotency and stock reconciliation.
- Reservation expiry endpoint protected by `CRON_SECRET`.
- Order status history and customer-facing marketplace tracking lookup that avoids exposing customer contact details.
- Admin-managed image upload via an S3-compatible object-storage presigned upload URL. Images are stored outside the Neon JSON content record.
- CMS routes for public published content and protected admin content; the trips and cars pages read from database-backed CMS records.
- Public catalogue feature cards now read the admin-managed catalogue and do not display invented ratings/review counts.
- Public FAQ/press/returns fallback copy revised to remove multi-vendor claims and unsupported guarantees, insurance, service-coverage and fulfilment promises.
- Sitemap/robots behavior uses the configured canonical domain; until a production HTTPS domain is configured, robots disallows indexing. Cart, favourites and tracking are excluded from the sitemap.
- Additive SQL migration for session versioning, rate limits, reservations, payment records and order-status history.

## Required deployment configuration

Set these in the hosting provider's encrypted environment settings. Do not commit secrets or upload a `.env.local` file.

### Required for the application

- `DATABASE_URL` — Neon PostgreSQL connection string.
- `SESSION_SECRET` — independent random secret, minimum 32 characters.
- `OTP_SECRET` — a different independent random secret, minimum 32 characters.
- `CRON_SECRET` — independent random secret used by the reservation-expiry scheduled job.
- `NEXT_PUBLIC_SITE_URL` — the final purchased HTTPS domain, once available.
- `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` and `PAYSTACK_SECRET_KEY` — matching test keys in staging and matching live keys in production. Never mix test/live keys.
- One email delivery option: `BREVO_API_KEY` + `EMAIL_FROM_EMAIL`, or `RESEND_API_KEY` + `RESEND_FROM_EMAIL`, or SMTP/Gmail variables. Use a sender identity accepted by that provider. Gmail App Passwords are not equivalent to a normal Gmail password.
- S3-compatible object storage variables for admin image uploads: `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BASE_URL`.

Google OAuth variables are optional unless Google sign-in is enabled. Configure the OAuth callback URL to the final domain before enabling it.

### Paystack webhook

Configure the Paystack webhook URL as `https://YOUR_DOMAIN/api/payments/webhook`. The application verifies the `x-paystack-signature` and then independently verifies the transaction with Paystack before fulfilment.

### Reservation expiry job

Schedule `GET https://YOUR_DOMAIN/api/cron/expire-reservations` and send `Authorization: Bearer $CRON_SECRET`. Run it at least every 5 minutes. Confirm the hosting platform's scheduled-job syntax and plan limits before launch.

## Database migration procedure — do not skip

1. Create a Neon branch or a restorable backup of the current production database.
2. Restore/copy production data into a staging branch.
3. Review `drizzle/0001_production_hardening.sql` with the actual schema and database owner.
4. Apply the migration to staging only. It is designed to be additive and repeatable; it adds columns/tables/indexes and associates existing submissions with accounts by normalized email. It does not intentionally delete business data.
5. Run all staging integration tests and inspect reservation/payment/order rows.
6. Only after successful sign-off, apply the reviewed SQL to production during a controlled maintenance window with a rollback/restore plan.
7. Do not run `npm run db:push` on production.

## First-admin account

Do not assume the seed administrator password in documentation is safe. Set a unique, long password and protect the admin mailbox. Verify the database's admin role assignment before opening the admin panel. Remove any temporary seed credentials after confirming the real admin login.

## Staging acceptance tests

Run these in a non-production environment using Paystack test keys and a test email inbox:

1. Register a customer. Confirm a six-digit code arrives by email, expires, cannot be reused, and five invalid attempts lock it.
2. Request a password reset. Confirm the hashed OTP verifies, the password changes, and all previous sessions are invalidated.
3. Log in as a customer and attempt admin APIs directly. Every admin mutation must return 401/403.
4. Log in as admin. Create a product with a real test price, image URL and known stock quantity. Confirm it appears on the public marketplace/homepage.
5. Edit that product in admin. Confirm the public product and checkout quote reflect the edit without code changes.
6. Set stock to zero. Confirm the item cannot be purchased.
7. Begin checkout for the last unit. Confirm a reservation is created and stock cannot be reserved by a second checkout while the hold is active.
8. Abandon checkout. Confirm the reservation expires and stock becomes available after the scheduled expiry job runs.
9. Complete a Paystack test payment. Confirm one order is created, payment is marked verified, stock is committed once and the customer receives the order reference.
10. Replay the same callback and webhook. Confirm no duplicate order and no second stock decrement.
11. Submit a forged amount, currency, email, product price or payment reference. Confirm the server rejects it.
12. Update order status as admin. Confirm the event history is recorded and customer tracking reflects only customer-visible updates.
13. Search a marketplace tracking reference while signed out. Confirm tracking works but exposes no name, email, phone, full delivery address or private admin notes.
14. Initiate a Paystack test refund. Confirm stock is restored once only after the provider reports the refund processed.
15. Create/edit trips and cars in admin. Confirm the public pages show the database-backed changes.
16. Upload a test image from admin. Confirm it is stored in object storage and the public page uses the resulting HTTPS URL.
17. Attempt cross-origin, oversized, invalid MIME, unauthenticated media, receipt, inventory and notification requests. Confirm rejection.
18. Confirm no fake testimonials, ratings, sales figures, unsupported guarantees, insurance promises or multi-vendor copy appear on public pages.
19. Test the full site on current iOS Safari, Android Chrome and desktop Chrome/Firefox; include keyboard navigation and screen-reader spot checks.
20. Verify canonical metadata, sitemap, robots, redirects, 404s, checkout return URLs and webhook delivery on the final domain.

## Release gate

This archive is a source-code release candidate, not a claim that live production checks have passed. The current execution environment did not complete `npm ci` within its available time, so a full `npm run typecheck`, `npm run lint` and `npm run build` could not be completed here. No live Neon migration, Paystack test transaction, object-storage upload or deployed-browser test was performed from this environment.

Before opening to customers, run:

```bash
npm ci
npm run typecheck
npm run lint
npm run build
```

Then complete every staging acceptance test above. Do not point customers at the deployment until those gates pass. A production domain, verified email sender, Paystack live keys, storage credentials, database migration and webhook/scheduled-job configuration are external prerequisites—not code features that can be truthfully simulated in a ZIP.

## Product content and brand policy

- Publish only products whose description, price, image, condition and stock have been confirmed by the admin.
- Admin uploads the approved Ghana-focused campaign and service imagery. Use Ghanaian/Black representation where people are shown; use Ghanaian places, architecture, interiors, products and landscapes where people are not needed.
- Do not use a public figure's likeness in a way that implies endorsement without permission.
- Do not invent customer reviews, testimonials, ratings, sales numbers, completed-project counts, warranties, insurance coverage, delivery reach or 24/7 support.
- Keep each division disabled/Coming Soon until the business is actually able to fulfil its published offer. Marketplace is the first launch priority; Victory Events remains an existing business division but should only be marked Live when operationally ready.
- Company registration/certificate and final legal identity details must be added when available. Privacy, terms, tax, consumer-return and data-retention policies should receive Ghana-qualified legal review before launch.
