# Payment sandbox

The payment test branch never falls back to the platform database. Its Prisma client verifies an independently created database marker before running queries. Payment credentials are encrypted with AES-256-GCM and provider records remain disabled.

## Isolated environment

- Provision a new, empty PostgreSQL test database. Verify its resource identity and connection details in the provider dashboard before applying any schema.
- Configure `AREES_PAYMENT_TEST_DATABASE_URL`, `AREES_PAYMENT_TEST_DATABASE_ID`, `AREES_PAYMENT_ENVIRONMENT=sandbox` and a new 32-byte base64 `AREES_PAYMENT_CREDENTIALS_KEY` only for the intended Preview branch. Never replace the platform `DATABASE_URL` or an existing encryption key.
- Initialize only the verified empty test database with the Prisma schema. Then create a separate `AreesPaymentTestEnvironment` table with an `id TEXT PRIMARY KEY` row matching the configured ID. This marker is deliberately outside production migrations.
- Do not run migrations or database initialization against production. The additive migration in this branch is not automatically deployed.
- Preview URLs may be protected by Vercel. Tamara webhook delivery requires a reachable endpoint. Any scoped bypass configuration and webhook registration require separate review. Do not put a bypass secret in public URLs.

For a newly provisioned empty Preview database, the optional bootstrap script is gated by
`AREES_PAYMENT_BOOTSTRAP=initialize-empty-test-database`, the exact repair branch, and
`VERCEL_ENV=preview`. It requires the separate test URL, platform URL, and an
`AREES_PAYMENT_TEST_DATABASE_ID` in the form `arees-payment-test-<UUID>`. It refuses
nonempty unmarked databases and creates the schema and marker in one transaction.
The Prisma Postgres managed `ppg.query_stats` view is permitted and left untouched.
Remove the bootstrap variable after successful initialization. This creates a schema
snapshot for testing and does not apply or alter production migration history.
Initialization also verifies an encrypted write and read in a rolled-back savepoint
and creates the synthetic `payment-sandbox-admin@example.test` account in the test
database only. Set a random branch-scoped `AREES_PAYMENT_TEST_ADMIN_PASSWORD` in
the secret manager before initialization. The account is never overwritten.
The password is not logged. Keep it in Vercel's encrypted environment settings
for authorized operators to sign in. Never reuse a production password.

An optional `AREES_PAYMENT_HTTP_SMOKE=run-once` on the exact Preview branch runs
the built application locally during the build against the marked test database.
It verifies login, the admin page, encrypted API persistence, redaction and
create-only conflict handling. It refuses an existing Tamara configuration and
removes only the exact synthetic record it created. Clear the flag after success.

## Tests

Run `npm run test:payments`, `npx prisma validate`, `npx tsc --noEmit`, `npm run lint` and `npm run build`.

For the HTTP integration test, use a fresh empty **local** database with the schema and a `local-test-` marker. Set the two test database variables above and run `npm run test:payments:http` after building. This test seeds synthetic accounts and orders, uses a mocked Tamara server, and refuses a nonlocal or nonempty database. Use a disposable database for each run.

The test covers encrypted persistence, role checks, strict thresholds, policy changes, signed notifications, duplicate processing, status verification and refund status. It does not establish a real Tamara connection. A super administrator can explicitly test the sandbox connection after storing sandbox credentials. Checkout tests require a synthetic `@example.test` administrator with Tamara's documented test phone number. Travel itineraries and risk information must be provided for categories that require them.

No live gateway endpoint is implemented here. Tabby and the other providers remain disabled until their own integration and verification are completed.
