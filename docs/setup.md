# HIR AI setup

## Local development

Use Node.js 22 (the version used by CI).

```sh
npm install
npm test
npm run build
```

Run the API gateway and Vite in separate terminals:

```sh
npm run server
npm run dev
```

The gateway binds to 127.0.0.1:8787. Vite serves the development frontend and proxies API requests. Configure provider credentials as server environment variables; never expose them in browser code or commit them.

## Cloud configuration

Cloud conversations are optional. Configure DATABASE_URL, AUTH_ISSUER, AUTH_AUDIENCE and exactly one of AUTH_PUBLIC_KEY or AUTH_JWKS_JSON. All must match the identity provider. The static JWKS option requires an explicit key rotation procedure. The SQL migration in server/migrations/001_cloud_schema.sql requires a PostgreSQL administrator and appropriate application role grants. Do not run it against production without reviewing the schema and backup plan. Profile provisioning and real database permissions must be verified separately.

## Verification boundaries

GET /health checks process liveness. GET /ready checks database availability and returns unavailable if no database is configured. Neither checks AI provider availability. CI runs unit tests and a frontend build; it does not validate live providers, PostgreSQL migrations, or deployment. Cloud rate limiting is per process. The current gateway binds loopback and requires an appropriately configured reverse proxy for remote access. The project has no committed npm lockfile yet; npm install is not a reproducible dependency snapshot.
