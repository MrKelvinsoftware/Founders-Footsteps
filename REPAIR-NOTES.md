# Founders & Footsteps — Integrated repair notes

This release candidate consolidates the marketplace repair, single-admin-seller model, authentication/security hardening, email OTP, stock reservation, Paystack verification, order status history, tracking, database-backed CMS, admin-managed media and public content/SEO corrections.

Read `RELEASE-READINESS.md` for the complete business rules, environment configuration, migration procedure, staging acceptance tests and release gates.

## Important boundaries

- The administrator is the only seller. There is no multi-vendor functionality.
- The admin CMS catalogue is the source of truth for marketplace product IDs, prices and stock.
- Public enquiries are not marketplace orders and cannot be treated as paid.
- Payment fulfilment requires Paystack verification; browser callback data is not proof of payment.
- Stock reservation requires the additive migration and the scheduled expiry job.
- Admin image uploads require S3-compatible object storage.
- Email OTP logic is implemented in the application, but actual email delivery still requires a configured SMTP/API provider and permitted sender identity.
- Do not run destructive schema operations or `drizzle-kit push` against production.

## Validation disclosure

The working environment did not complete dependency installation within the available execution time. A full TypeScript check, lint, production build, live Neon migration, Paystack transaction, object-storage upload and deployed-browser QA have not been completed here. This archive must pass the documented staging release gates before public launch.
