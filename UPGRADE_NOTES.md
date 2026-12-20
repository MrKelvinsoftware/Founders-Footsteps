# Founders & Footsteps — integrated release candidate notes

This file supersedes earlier partial-repair notes. The current project source and the release-readiness document are the authoritative package contents.

## Core implementation areas

- Single-seller marketplace: admin is the sole seller and manages all products, prices, imagery, stock and fulfilment.
- Checkout: server-side pricing and delivery calculation, expiring stock reservation, Paystack initialization and independent transaction verification.
- Payment processing: signed webhook validation, Paystack re-verification, idempotency and reconciliation.
- Orders: canonical marketplace submissions, order status event history, customer tracking, refund initiation and stock restoration after refund confirmation.
- Security: signed HttpOnly sessions, server-side role checks, email OTP hashing/expiry/attempt limits, same-origin checks, request throttling and protected admin APIs.
- CMS: admin-managed catalogue and service content; public pages read published CMS data.
- Media: admin-only presigned uploads to S3-compatible storage; image URLs rather than Base64 blobs are stored in CMS content.
- Content policy: no fabricated reviews, ratings, testimonials, sales metrics, unsupported insurance or warranty promises, or multi-vendor claims.
- SEO: canonical host is environment-configured; sitemap omits private/utility pages; robots disallows indexing until a production HTTPS domain is configured.

## Database migration

`drizzle/0001_production_hardening.sql` is an additive migration for session versioning, rate-limit storage, marketplace reservations, payment records and order status events. Back up Neon and apply to a staging branch first. Review against the actual production schema before applying. Do not use `db:push` against production.

## Environment and live services

See `.env.example` and `RELEASE-READINESS.md`. Live operation requires Neon, matching Paystack credentials, a configured email sender/provider, object storage, a cron secret and scheduled reservation-expiry job, and the final HTTPS domain.

## Verification status

No live production database, Paystack, email sender, object storage or domain was accessed or modified while creating this archive. `npm ci` timed out in this environment; therefore full typecheck, lint and build are not certified. Complete the staging acceptance checklist in `RELEASE-READINESS.md` before customer launch.
