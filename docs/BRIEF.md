# Bubbli — Product brief

## Mission
Slack-like conversation intelligence for existing messaging platforms, starting with personal WhatsApp. Bubbli is not a messaging replacement or a task manager. It provides authorized conversation evidence, context and recaps to the user and their chosen AI agents.

## Core experience
- Chats: selected individual and group conversations, saved labels, date-range history imports, source provenance, topic following, removal.
- Assistant: contextual evidence retrieval, conversation recaps and editable drafts. Do not invent decisions. Never automatically send.
- Connections: explicit source connection status and narrowly scoped, revocable agent access. Manual fictional context handoff is available; direct agent integration is not yet implemented.
- Overview: concise conversation highlights and entry points, no task creation or task dashboard.

## Boundaries
Only participant-authorized, redacted or fictional content in the prototype. Personal WhatsApp live message access remains unresolved; no private-store access or unsupported pairing. No hidden monitoring, private-data uploads, account impersonation or unrestricted agents. No real-data persistence until authorization and isolation are verified. Agents may manage their own downstream reminders or tasks; Bubbli supplies context only.

## Design
Four primary destinations: Overview, Chats, Assistant, Connections. Topics within Chats; Settings secondary. Follow Apex tokens, responsive layout and progressive disclosure; restrained lavender, mint and peach. No clutter.

## Release gates
Verify web build, browser walkthrough, Android APK and supported sharing. Complete account isolation and consent/revocation before any real-data agent connection. Validate AI provider budget and privacy before activating model calls. Use Vercel; Railway excluded.

Assistant UX: named local chat assistant with independent threads and explicit deletion; prompts, contextual evidence and editable drafts appear in the conversation, not separate tools. External-agent setup must use truthful connection states.

The approved Bubbli visual direction in DESIGN.md is mandatory across screens; preserve Apex typography and spacing. Use commas and periods naturally instead of unnecessary dashes.
