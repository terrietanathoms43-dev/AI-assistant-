# Account-mode foundation

Status: dedicated Supabase test project provisioned; initial preferences table and policies verified. Demo deployed on Vercel. Account preview not yet verified. No real conversations should be used.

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

## Provisioning verification (2026-12-01)
The dedicated ContextBridge project is healthy. The bootstrap SQL was applied by the owner in the Supabase SQL editor after the migration connector failed. Read-only catalog queries confirmed RLS enabled, four owner-scoped policies, no anonymous table privileges and authenticated CRUD grants. Security advisors returned no warnings at initial verification. Subsequent count-only query confirmed zero auth accounts and zero preferences. The generated public schema is checked into lib/db/database.types.ts and the server client is typed against it. Compile and end-to-end verification remain pending.

Hosting: Railway rejected project creation because the trial expired. Vercel team access returned 403; authorization is required. No new hosting service, paid plan or deployment was created. The Supabase URL and publishable key are available through the authorized connector; configure them in the selected host's environment, not in source control. Use a dedicated personal/free testing environment within applicable platform terms. Never store real message data in this prototype.

Phone-only workflow: no laptop installation required. Use hosted CI and a phone browser for test verification. The future supported Android companion, if needed, can be built through cloud CI and must be separately validated. Do not rely on a locally installed model or SDK.

## Release preparation
Vercel demo build e7d2620 passed installation, compilation and TypeScript, and was marked READY. Railway is excluded by owner request; no expiring hosting trials or paid upgrades. Preview-only mode and the dedicated Supabase publishable configuration are set. Production remains a fictional demo; do not overwrite its pre-existing database integration. OPENAI_API_KEY exists as a sensitive production variable; no model calls enabled, and no cost or privacy assumptions. Before activating AI, obtain explicit cost approval, verify provider terms and configure authenticated, bounded usage with fictional inputs. No real message storage or monitoring.
