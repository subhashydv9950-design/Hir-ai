# Live integration verification

Use an isolated staging environment and disposable test accounts. Do not commit credentials or real tokens.

## Preconditions

- Node.js and locked dependencies installed with npm ci.
- Dedicated PostgreSQL database, migration applied by an authorized operator.
- Database application role has only required permissions; never use the migration administrator for the application.
- Configure DATABASE_URL, AUTH_ISSUER, AUTH_AUDIENCE and exactly one of AUTH_PUBLIC_KEY or AUTH_JWKS_JSON in the server environment.
- Configure one supported AI provider using server-only environment variables. Never expose provider secrets to Vite or the browser.
- Use a dedicated staging authentication project and verify its issuer, audience and signing configuration against the backend.

## Verification sequence

1. Run npm test and npm run build; record the commit SHA.
2. Start the backend in an isolated environment and verify GET /health and GET /ready. Do not expose the loopback listener directly.
3. Sign in with a disposable account using the staging identity provider. Never paste its token into logs or documentation.
4. Create a conversation through the application, then reload and confirm it belongs to the same account.
5. Send one non-sensitive prompt through cloud chat. Confirm one user message and one assistant message appear after reload.
6. Verify a second disposable account cannot access the first account's conversation.
7. Sign out and verify protected cloud routes reject subsequent requests.
8. Remove disposable conversations and accounts according to staging retention policy.

## Failure handling

- Record sanitized HTTP status, correlation identifiers if available, and the commit SHA.
- Do not record Authorization headers, passwords, tokens, database URLs or provider keys.
- Stop on unexpected authorization behavior. Revoke affected staging credentials if exposure is suspected.
- Do not promote to production until tests and staging checks pass and an authorized reviewer approves deployment.
