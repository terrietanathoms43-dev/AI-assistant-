# ContextBridge — Build plan

Decisions are locked for the first prototype. Production integration decisions require validation.

Status: initial UI and local domain prototype; verification pending. Reference: Apex-Team-Skills main at d508e4a80827f6e0a78e219becf75145475c5043.

## 0. Ground rules
Node 22, Next.js 16 App Router, strict TypeScript, Tailwind v4, Geist, Lucide, next-themes. Exact direct dependency versions are in package.json. Generate and commit a lockfile after the first successful dependency install. Development port 3021. No paid services are needed initially. No real message data in Git, logs, telemetry, or external services. The Apex UX file returned 404; use the README and UI recipes pending access.

## 1. Architecture
Server-rendered route shell and page headers; small client components for filters and session interactions. Production: Next server actions with Zod validation → authenticated viewer → permission → transaction → typed ActionResult. PostgreSQL + Drizzle, Better Auth with database sessions, per-user DAL scope. Supabase may supply managed PostgreSQL; no separate auth provider selected for production yet. AI provider adapter initially local, then optionally hosted with explicit permission. No Redis or queue dependency in the prototype. An isolated worker may be added only after validating continuous operation. Vercel hosts the demo; isolated preview account testing is the next release gate. Railway is excluded.

## 2. Routes
/ Today — next action and relevant context
/conversations — selected sources, search, evidence and redacted excerpt
/topics — explicit topic watch list and source links
/commitments — personal tasks and review
/assistant — local evidence retrieval; clearly labelled non-AI prototype
/settings — theme, source permissions and integrations

Both desktop and phone: four primary destinations (Today, Chats, Tasks, Assistant). Topics is a contextual Chats view, not a primary destination. Settings is a desktop utility link and mobile top-bar action. Existing routes remain intact.

## 3. Roles and permissions
Prototype has no login and no server persistence; sample data only by default. Excerpts require an affirmative consent checkbox and are discarded on refresh. Production: owner and scoped external agent; agents cannot see data outside explicit grants; revocation takes effect before subsequent access. No covert access, no automatic reply sending.

## 4. Planned schema (not provisioned)
users; sessions; sources(owner_id, provider, consent_state); conversations(owner_id, source_id, title, coverage); messages(owner_id, conversation_id, timestamp, body, provenance); topics(owner_id, name); topic_messages(owner_id, topic_id, message_id); commitments(owner_id, message_id, title, due_at, status); agent_grants(owner_id, scopes, revoked_at); audit_events(owner_id, action, created_at). Enforce owner scope in SQL and authorization. Cascade deletion; minimize retention; no raw message logs.

## 5. Core behavior
Search is deterministic term matching in this prototype and returns evidence, not invented conclusions. A topic can be followed/unfollowed. Commitment candidates are confirmed or dismissed by the user; completion and dismissal can be undone. Recent conversations use newest-first ingestion order for the local prototype. Explicit excerpts are local, never automatically collected, and can be removed. Connection screens never claim an unconnected provider is active.

## 6. Design system
Owner-approved direction update (2026-12-01): retain violet primary, allow restrained lavender, mint and peach supporting tokens and one custom Today illustration; this intentionally departs from the strict monochrome-first Apex default. Neutral reading surfaces, 4px rhythm, 10px radius, consistent outline icons, PageHeader and Panel. No gradients or card shadows. Progressive disclosure for excerpt forms and task history; avoid new primary tabs. See docs/DESIGN.md. Responsive 390×844 and 1280×900; light and dark; keyboard focus and meaningful labels.

## 7. Tests and personas
Fictional demo owner and separate future isolation persona. Pure search and task-transition tests; walkthrough should verify navigation, search, consent gating, removal, theme, mobile overflow and no external connection. Real auth, DAL isolation and signed-in persona walkthroughs are required before persistence. Playwright production-server walkthroughs cover all four size/theme combinations; screenshots must be reviewed. Full suite remains unverified until CI runs. No test bypass in production.

## 8. Steps
A0 — repository, docs, tokens, responsive shell, demo state; run typecheck/lint/unit/build and browser walkthrough.
A1 — auth, DB, permissions and isolation, seeded test users.
B — authorized source import, evidence and topic tracking with persistent user controls.
C — local intelligence adapter, candidate commitments, draft review and reminders.
D — validate supported WhatsApp integration with consenting test participants; measure coverage; no unsupported account automation.
E — scoped MCP/API integration, then additional supported channels.
F — security review, QA, accessibility, retention and deployment.

## Risks
Full personal WhatsApp live history is not available through the official Business API. Exact access and reply coverage remain unresolved. ChatGPT custom MCP availability depends on account and workspace. Always-on hosting and cloud model usage may cost money. No production claims until verified.

## Decision log — account foundation (2026-12-01)
For the first account slice, use Supabase Auth SSR and the user-scoped Data API (RLS), replacing the proposed Better Auth/Drizzle combination for this slice. Keep server actions and owner-scoped DAL. The only provisionable table is workspace_preferences; all conversation, agent, task and topic persistence remains deferred until consent, isolation and architecture review. Account mode is explicit and redirects unauthenticated users; demo mode remains fictional. See docs/INFRASTRUCTURE.md for setup and acceptance checks. The dedicated database is provisioned and the demo build passed. Account-mode testing remains outstanding.

## Local productivity improvements
Create and complete practice tasks, optionally choose a due date, create and remove session topics, and view the resulting task dashboard and matching evidence. All new entries remain in browser memory and reset on refresh. These are not durable reminders, automated message extraction, or external AI. No extra primary navigation tabs.

## Selected-chat requirement
For a future supported messaging connection, display the user's own saved contact label or group title when explicitly provided by an authorized source. Never merge chats by a display label: use distinct opaque IDs. The current session-only prototype lets users manually add fictional aliases for selected individual or group chats, rename them, explicitly add redacted excerpts and remove a selected chat with its local evidence. Assistant retrieval can be restricted to a selected chat. No device contacts permission, real WhatsApp sync, background access, phone number collection, server persistence, or automatic sending is implemented. User declined test account creation and signup changes; authentication verification remains deferred.

## Supported WhatsApp file intake
Personal account live access is not available via the official Business API. Implemented a bounded, browser-only text export parser and explicit message selection in Chats. The filename may suggest a saved chat label; user confirms/edits it. Preserve original sender/time text without guessing date order. Only selected messages enter the session and removal clears their evidence. Fictional or consented redacted files only until security review; no account pairing, raw exports on servers, phone credentials, or live monitoring. Limits: 128 KB file, first 100 supported messages, 2,000 characters per message. English Android/iOS timestamp layouts supported; other layouts may require additional parsers. Official export reference: https://faq.whatsapp.com/1180414079177245/ .

### Date-range intake
Users explicitly select start/end local date and time, and the export's date order (DMY, MDY or YMD). Range filtering occurs before the 100-message preview cap. Original timestamp text is retained and only reviewed selections enter the browser session. The Android companion accepts a user-shared text export through the Sharesheet for a local range preview. No direct database access or unattended retrieval of WhatsApp history; WhatsApp controls export availability and length. No cloud transfer or persistent private data.

## Connected local workflow
Import range selection can be confirmed in one action or refined message-by-message. Every evidence item supports a user-authored task candidate, which enters review with its original source ID. Tasks can be edited, completed or removed; dated open tasks are prioritized in the dashboard. Removing an imported chat or clearing local evidence removes its dependent tasks. Planning briefs group explicit keyword matches by possible actions, timing and open questions; they do not infer agreements or deadlines. All features remain local and session-only; no API use or new permissions. Account, native APK, private-data persistence, and live sync remain release gates.

## Repeat intake and context retrieval
A repeat import must explicitly select the existing chat; identical labels never auto-merge. Match exact sender/time/body occurrence counts within that chat only, preserving repeated occurrences within a file. Imported sender provenance remains unchanged on chat renames. Assistant ranks significant-word matches for natural-language questions, returning original evidence only; this is not external AI. Android can save a reviewed redacted range via the system document picker for explicit web reimport, with no automatic upload or new permission. No paid requests or cloud conversation persistence enabled.

## Superseding product decision — 2026-12-01
The owner clarified the product is Slack-style conversation intelligence for WhatsApp and external agents, not task management. This section supersedes earlier task/commitment plans. Remove task UI, provider state and domain helpers; legacy /commitments redirects to Overview. Four main destinations: Overview, Chats, Assistant, Connections. Maintain topics, imports, evidence, recaps, and drafts. Connections lists actual availability and supports copying explicitly selected fictional context as a manual handoff. No external tool receives private chat data; no live MCP/agent connection or AI model enabled. Agent integration and secure consented source access remain the next major milestones.

## App-first native import
The Android companion now initiates the requested date range before opening personal WhatsApp via its launcher. WhatsApp's explicit share action remains necessary. The receiving activity previews the shared text using the retained range and supports a named, searchable local conversation without saving a file. Range preferences only may survive activity recreation; no content persistence. One native imported conversation at a time; browser fallback remains separate. Direct browser/agent transfer is not implemented.

## Browser entry point correction
The Chats screen now presents Import from WhatsApp as the primary action. A package-targeted Android browser intent opens the companion's import form, with an Android build-status fallback if the installed app cannot handle the link. Manual file intake is explicitly secondary and collapsed. The deep link carries no conversation content, never starts data retrieval, and never grants permissions. Native session and browser session remain separate; do not imply automatic transfer. Device/browser and APK verification remain outstanding.

## Chat-first assistant and sample connector
Assistant uses a single composer, named assistant, per-session thread history, new/delete controls, source scope, original evidence and editable drafts. Threads remain in memory across navigation; deleting a source or clearing imports resets assistant threads to avoid retaining source-derived content. Replies are deterministic local retrieval and generic draft templates, not model-generated. No automatic send. The public /api/mcp-demo endpoint exposes only fictional examples via a minimal read-only stateless JSON-RPC MCP implementation. ChatGPT setup links and URL copy are actionable; supported account and client interoperability must be verified before claiming connection. No private data access, authentication changes or API spending.

Reply handoff: a reviewed draft can be passed to the supported browser system share sheet on explicit user action. The user selects WhatsApp, recipient and confirms sending in that app. Copy remains the fallback. No recipient is guessed and no message is claimed delivered.

## In-app Android download
The browser intent fallback now goes to /download, not the repository. The download screen checks public versioned preview releases and links only to an uploaded APK in the exact project. Successful main-branch Android checks produce a prerelease asset and checksum through a separate publish job. No repository credentials in the app. APKs are development builds with debug signing and no guaranteed update path; production signing and device validation are separate gates. If publication is unavailable the screen shows an honest unavailable state.

### WhatsApp handoff correction
Opening a conversation is not an authorization or data transfer. Explain the supported explicit share step before launching WhatsApp, show a waiting status, and accept only a single explicitly shared text document through standard Android URI handoff. No private database access or additional permissions. Actual device handoff and web transfer remain unverified/incomplete.

## Import reliability correction
Native preview 0.1.1 broadens explicitly shared document MIME compatibility, accepts a bounded single-text ZIP or plain UTF-8 text, raises the native input cap to 2 MB, supports inline text, and permits range/date-format correction after receipt. No extra permissions or background collection. Added pure-Java reader checks including archive expansion limits. Native-to-browser transfer remains a separate unresolved feature. Build and on-device handoff must pass before claiming complete functionality.

## Approved Bubbli brand
Owner approved the playful illustrated Bubbli concept. Shared web and Android visual primitives now follow docs/DESIGN.md, preserving Apex typography and layout and existing functionality. Android uses matching light/dark resource palettes, platform sans and scalable text. Brand change is display-only; identifiers and download routes remain stable. Visual screenshots, Android preview 0.1.2 build and device verification are outstanding.

## Import preview 0.1.3
Improve explicit Android share receipt, show received/confirmed status, support additional text and ZIP MIME labels, suggest a file display name after consent, retain decoded text in memory during date-range review, and scroll to the imported conversation. Browser fallback now accepts 2 MB, matching Android. Normalize dotted AM/PM and Unicode dash timestamps. No new permissions, network uploads or background access. Native and browser sessions remain separate. Device handoff remains unverified.
