# Phase 8.3: authentication and migration verification

Status: integration design, not deployed or executed.

## Session contract
A future authentication adapter must verify the provider-issued session server-side.
Never accept a user ID from request JSON, query parameters, or unsigned cookies.
Return 401 for missing or invalid sessions, without leaking provider details.

## Database transaction contract
Each request must acquire one database connection, begin a transaction,
set app.user_id from the verified session with a transaction-local setting,
perform owner-scoped queries, then commit or rollback before releasing.
Never reuse an identity across pooled requests.
The application database role must not own the tables or have BYPASSRLS.

## Migration verification
Run against an isolated PostgreSQL database before deployment:
- apply migration twice and check idempotence
- missing identity returns no private rows
- user A cannot read, modify or delete user B records
- mismatched message owner and conversation are rejected
- transaction rollback and pooled connection reuse do not leak identity
- profile deletion cascades only to that owner's data

## Future chat endpoints
GET /api/conversations
POST /api/conversations
GET /api/conversations/:id/messages
POST /api/conversations/:id/messages
DELETE /api/conversations/:id

All endpoints require a verified session and ownership checks.
Add pagination, rate limits and request size limits.
Do not upload existing local chat history without explicit consent.
No database credentials or authentication secrets should be committed.
