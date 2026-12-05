# Arees Travel KSA — Payment readiness (fail closed)

## Verified architecture and restrictions
- Admin payment pages now have a server-side SUPER_ADMIN session gate.
- The bank account API already checks SUPER_ADMIN and persists bank accounts through Prisma.
- Provider setup UI is a preview. No payment credentials may be entered until secure storage and DB isolation are verified.
- Payment provider connection status must never be inferred from a UI toggle.
- The rebrand branch and domain do **not** establish database isolation.
- No production migration, credential activation, checkout charge, or webhook settlement has been authorized by this change.

## Prerequisites before storing secrets
1. Prove preview DATABASE_URL resolves to an isolated non-production database without exposing its credentials.
2. Add and review a Prisma migration for encrypted provider settings and audit events, then apply only to isolated staging.
3. Configure a dedicated `AREES_PAYMENT_CREDENTIALS_KEY` secret (32 bytes, base64) only for the isolated environment. Never commit or return it.
4. Add authenticated server-only APIs for provider configuration; GET must return metadata and booleans, never secret values.
5. Add per-provider sandbox connection checks with bounded timeouts and safe error redaction.
6. Implement server-side order-total validation, idempotency, provider callbacks, signature validation, reconciliation, cancellation and refunds.
7. Require provider sandbox evidence and explicit approval before live financial activation.

## Provider distinctions
- Tamara: hosted checkout must be verified against the official API and webhooks.
- MADFU: initialize token, login, checkout and webhook must be implemented against the provider documentation; staging and production endpoints must never be mixed.
- Neoleap is a separate gateway, not MADFU.
- PayPal email alone is not an API integration.
- Qitaf and Mokafaa require partner authorization, not only toggles.

## Release checks
- Run lint, typecheck, build and payment tests.
- Check Vercel deployment status and the live domain independently.
- Test unauthorized access to admin payment settings and API endpoints.
- Do not claim a provider is active without a completed sandbox transaction and verified server-side confirmation.
