# HIR AI 2.0 Master Plan
Founder & developer: Subhash Yadav

## Vision
One independent workspace for AI chat, agents, tools, knowledge and existing video creation. Free-first, never promise unlimited free usage or bypass quotas.

## Architecture
- Existing React/Vite frontend remains intact; add feature modules incrementally.
- Chat UI uses a provider-independent message contract: role, content, id, status, provider, model.
- Server-side gateway planned for Gemini, Groq and OpenRouter; optional local Ollama.
- Keep secrets exclusively on server; no API keys in browser, repository or logs.
- Model registry stores provider, identifier, capabilities, pricing and verification date. Refresh dynamically; unknown pricing is not free.
- Router filters by capabilities, free eligibility and health. Bound retries, respect Retry-After, avoid replay after visible output or tool side effects.
- Agent and skill registry uses explicit permissions, trusted manifests and audit records.
- Development persistence: SQLite or browser local storage; PostgreSQL for production when needed.
- Existing video studio remains a separate feature.

## Milestones
1. Audit repository and preserve video studio.
2. About and founder page.
3. Chat UI, local conversations and provider selection.
4. Server gateway and provider adapters.
5. Free-only routing and health status.
6. Model catalog and sync.
7. Agents and skill registry.
8. Knowledge and retrieval.
9. Video integration, tests, release.

## Acceptance criteria
- Chat and About navigation work without deleting studio data.
- API failures are visible; no fabricated model output.
- Unit tests cover routing and error normalization.
- Production build and browser smoke tests pass before merge.
- Public contact email is intentionally displayed in About.
