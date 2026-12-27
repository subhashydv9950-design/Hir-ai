# HIR AI assistants

The agent registry contains general, research, coding, study and creative profiles.

GET /api/agents returns public profile information. POST /api/chat accepts an agent identifier. The server adds the corresponding system instruction and rejects client-supplied system messages.

The assistants are prompt-based profiles, not autonomous agents. They do not browse, run code, access files, or invoke external tools. The research profile can analyze user-provided material and should not claim independent verification.

Provider credentials, quotas and availability remain separate concerns. Tests can be run with npm test after installing dependencies. Production deployment requires separate authentication, rate limiting and security review.
