# Skills

GET /api/skills lists public skill metadata. POST /api/chat accepts up to three distinct skill IDs compatible with the selected agent.

Skills are server-owned prompt instructions, not executable plugins. The registry exposes metadata only; no arbitrary client instructions or code are executed. Changing agents clears selected skills in the UI.

To add a trusted built-in skill, update server/skills.mjs and add tests. External tool execution is not implemented. Any future tool adapter requires explicit authorization, input validation, permissions, timeouts and isolation.

Run npm test after installing dependencies. Production deployment and live model verification remain separate steps.
