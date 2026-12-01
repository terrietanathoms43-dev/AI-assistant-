# Account-mode foundation

Status: code prepared, not provisioned or deployed. No real conversations should be used.

## Decision
Use Supabase Auth and the user-scoped Data API for the initial account/persistence slice, rather than implementing separate Better Auth and a privileged PostgreSQL connection. This is a deliberate deviation from the original Apex Drizzle plan for this slice: fewer credentials and database RLS at the boundary. Continue Apex server-first routes, DAL, and server actions. A Drizzle schema for future domain tables is deferred until the data model and consent requirements are finalized. Auth and data API use a publishable key, not a service-role key.

## Setup gates
1. Select a dedicated Supabase organization/account and create a free-tier ContextBridge test project if capacity allows. Never reuse other projects. Review cost before provisioning.
2. Apply db/bootstrap.sql in the new project once; verify the table, grants and all four policies; run advisors. No conversation tables yet.
3. In authentication settings disable public sign-ups for the test, create two separate synthetic test accounts (confirmed email accounts with individually chosen passwords). Never share passwords in chat, code or logs.
4. Set the environment values from .env.example in local .env.local or the intended test deployment secret settings. Set CONTEXTBRIDGE_MODE=account only when configured. Default without the flag is explicitly a fictional-data demo.
5. Test unauthenticated navigation to each workspace route, correct and incorrect login, sign-out, refreshing the session, account switching, and database label saving. Confirm neither test account can read, update, insert or delete the other user's rows. Test unauthenticated Data API reads/writes are denied. Check results in the dedicated project, with synthetic rows only. Delete test rows when finished.
6. Do not enable real message collection or agent access before build, auth, isolation, retention and consent verification. Full personal WhatsApp access is not solved; validate with explicitly shared synthetic excerpts before exploring official supported access options. No hidden monitoring or unattended sending.

## Connection check (2026-12-01)
GitHub read/write, Supabase linked accounts, Railway and Neon list operations returned results. No dedicated ContextBridge project identified. Vercel returned 403 for its team scope; authorization only needed if using Vercel. Android Studio and local Ollama require a computer and manual installation. npm registry DNS fails in the local execution environment, so build and new dependency lockfile remain outstanding.

## References
https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs
https://supabase.com/docs/guides/database/postgres/row-level-security
