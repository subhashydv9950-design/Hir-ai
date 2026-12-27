# Cloud session security and deployment checklist

Status: design checklist, not a deployed or tested implementation.

## Browser session
The current Supabase REST adapter keeps tokens in memory. Reload requires sign-in. Do not treat localStorage as secure token storage. For persistent sessions, prefer a server-managed session with HttpOnly, Secure, SameSite cookies, CSRF protection, session rotation and explicit expiry. Browser requests should never receive a service-role key.

## Cloud messaging
Authenticate every conversation and message request. Verify conversation ownership in the database. Persist assistant responses only through a trusted server path. Keep local and cloud conversations separate until conflict handling and deletion semantics are defined.

## Retry and cancellation
Retry only idempotent operations with stable IDs. Respect AbortSignal and distinguish cancellation from network failures. Avoid automatically replaying failed writes with unknown outcomes without idempotency.

## Before deployment
- Run unit tests and production build.
- Update the dependency lockfile and review package changes.
- Run migrations against a disposable database first.
- Test authenticated requests for two distinct users.
- Verify cross-account reads and writes fail.
- Test expired tokens, sign-out and refresh.
- Verify HTTPS and cookie settings in the target environment.
- Configure server secrets outside source control.
- Test backup and recovery before storing real user data.

## Current limitations
No live database, persistent session, direct cloud messaging, full two-way synchronization or production deployment is established by this checklist.
