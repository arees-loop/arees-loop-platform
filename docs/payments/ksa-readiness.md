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

## Credential field review (2026-12-12)

The payment-method settings form uses these integration credential names:

- **Tabby:** Secret Key and Merchant Code, matching the official checkout API's bearer token and required `merchant_code`. Confirm the Saudi endpoint and sandbox account with Tabby before making requests.
- **Tamara:** API Token and Notification Token. The API token authenticates server calls; the notification token is needed to verify notifications. Tamara's public key is for storefront widgets and is not required for the server checkout flow. Sandbox and production use separate base URLs and credentials.
- **MIS Pay:** App ID and App Secret, corresponding to `x-app-id` and `x-app-secret` in MIS Pay's API credentials guide.
- **MADFU:** API Key, Authorization token, App Code, username, password, and Platform Type ID. Its integration flow initializes and signs in to obtain JWT tokens; these settings do not mean the API flow is implemented.
- **Emkan:** The visible API Key, API Secret, and Merchant ID labels are described by Salla's merchant setup guide. A public Emkan API reference confirming the exact fields and API behavior was not located, so treat these labels as provisional until Emkan confirms them.

Official references reviewed: [Tabby checkout API](https://docs.tabby.ai/api-reference/checkout/create-a-session), [Tabby KSA integration guide](https://tabby.sa/en-SA/help-business/selling-with-tabby/integrating-with-tabby), [Tamara API quick start](https://docs.tamara.co/docs/direct-quick-start-guide), [Tamara webhook registration](https://docs.tamara.co/docs/webhook-subscription), [MIS Pay credentials](https://doc.mispay.co/docs/credentials), and [MADFU API reference](https://madfuapis.readme.io/llms.txt). Emkan's field labels are referenced from the [Salla setup article](https://help.salla.sa/en/article/enabling-the-bnpl-emkan/era3k5had61w2de5zacmb82w), not an Emkan developer reference.

## Current environment evidence

The requested branch has a branch-scoped `BLOB_STORE_ID`; it has no branch-scoped `AREES_PAYMENT_CREDENTIALS_KEY`. Vercel metadata also lists a sensitive `DATABASE_URL` for both Preview and Production without branch scoping. Its value was not retrieved, but this means Preview may use the same database connection as Production. The shared database migration state and backup validity remain unverified. No credentials were stored and no provider request or transaction was tested. Do not add the encryption key or apply the migration until Preview database isolation (or an explicitly approved shared-database plan), backup restoration evidence, and the exact target are independently confirmed.
