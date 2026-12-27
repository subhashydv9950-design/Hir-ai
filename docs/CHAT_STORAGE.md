# HIR AI conversation storage

Phase 4 uses browser localStorage as a zero-cost development persistence layer, not a server database.

- Key: hir-ai-conversations-v2
- Version: 2
- Legacy key: hir-ai-chat-v1
- Shape: { version, active, provider, chats: [{ id, title, messages, updatedAt }] }
- The legacy history is imported when the v2 key is absent. The legacy key is retained.
- Conversation titles default to the first user message.
- Provider choice persists on the same browser origin.
- Storage failures show an error; messages can still exist in the current session.
- Clearing browser data or switching browsers can remove or isolate history.
- No authentication, encryption, server sync, or cross-device history is implemented.
- Do not use this development storage for sensitive information.
- Run tests with npm test after installing dependencies.
- Future production design: authenticated per-user database, access controls, backup and retention policies.
