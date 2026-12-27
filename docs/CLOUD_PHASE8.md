# Phase 8: Cloud accounts and chat storage

Status: design only. No cloud database, login provider, or sync has been deployed.

## Proposed scope
- Authenticated user accounts and per-user conversations
- Server-side ownership checks on every conversation operation
- Local drafts retained until an explicit sync policy is implemented
- No API provider keys in the browser

## Suggested relational model
- profiles: id (references authenticated user), display_name
- conversations: id, owner_id, title, created_at, updated_at
- messages: id, conversation_id, role, content, created_at

## Security requirements
1. Verify sessions server-side, never trust client-supplied owner IDs.
2. Enable row-level access policies or equivalent owner-scoped queries.
3. Keep privileged credentials server-only.
4. Add pagination, request limits, input validation and backups before production.
5. Test cross-user reads, writes and deletes.
6. Obtain consent before uploading existing local conversations.

## Implementation gates
- Choose a database and authentication provider.
- Add migrations and local development setup.
- Add server endpoints with authorization tests.
- Connect frontend login and explicit sync controls.
- Verify locally and in staging before production.
