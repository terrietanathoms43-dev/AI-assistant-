# ContextBridge

A WhatsApp-first conversation intelligence workspace, built using Apex standards.

## Run the first prototype

Requires Node.js 22 or later.
```sh
npm install
npm run dev
```
Open http://localhost:3021. The prototype uses fictional sample conversations and locally entered, redacted excerpts held in browser memory only. No live WhatsApp account, AI provider, database, or external agent is connected. Refreshing clears session edits.

```sh
npm run typecheck
npm run lint
npm run test:unit
npm run build
npx playwright install chromium
npm run test:walk
```

See [product brief](docs/BRIEF.md), [build plan](docs/PLAN.md) and [builder handoff](AGENTS.md). Do not put actual conversations or credentials in this public repository. Production deployment is not approved until security and integration checks pass.

## Account-mode foundation

See [infrastructure setup](docs/INFRASTRUCTURE.md). Account mode adds sign-in/sign-out and a user-owned workspace label after a dedicated Supabase project is configured. It does not enable live WhatsApp or persistent conversation data. Do not use real data until isolation tests pass.
