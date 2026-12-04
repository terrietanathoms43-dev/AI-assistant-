# Bubbli — Product brief

## Mission
Slack-like conversation intelligence for existing messaging platforms, starting with personal WhatsApp. Bubbli is not a messaging replacement or a task manager. It provides authorized conversation evidence, context and recaps to the user and their chosen AI agents.

## Core experience
- Chats: selected individual and group conversations, saved labels, authorized encrypted backup imports, source provenance, topic following, removal.
- Assistant: contextual evidence retrieval, conversation recaps and editable drafts. Do not invent decisions. Never automatically send.
- Connections: explicit source connection status and narrowly scoped, revocable agent access. Provider-neutral MCP and REST retrieval of public fictional examples is available. Setup is per compatible agent; private imported-chat retrieval is not enabled.
- Overview: concise conversation highlights and entry points, no task creation or task dashboard.

## Boundaries
Only participant-authorized, redacted or fictional content in the prototype. Personal WhatsApp live message access remains unresolved; no private-store access or unsupported pairing. No hidden monitoring, private-data uploads, account impersonation or unrestricted agents. No real-data persistence until authorization and isolation are verified. Agents may manage their own downstream reminders or tasks; Bubbli supplies context only.

## Design
Four primary destinations: Overview, Chats, Assistant, Connections. Topics within Chats; Settings secondary. Follow Apex tokens, responsive layout and progressive disclosure; restrained lavender, mint and peach. No clutter.

## Release gates
Verify web build, browser walkthrough, Android backup-only APK and supported backup imports. Complete account isolation and consent/revocation before any real-data agent connection. Validate AI provider budget and privacy before activating model calls. Use Vercel; Railway excluded.

Assistant UX: named local chat assistant with independent threads and explicit deletion; prompts, contextual evidence and editable drafts appear in the conversation, not separate tools. External-agent setup must use truthful connection states.

The approved Bubbli visual direction in DESIGN.md is mandatory across screens; preserve Apex typography and spacing. Use commas and periods naturally instead of unnecessary dashes.

## Universal agent access
No manual conversation copying in the primary connector flow. Compatible agents can list, search and read fictional conversations using /api/mcp-demo (Streamable HTTP legacy protocol) or /api/agent-demo (REST GET). Test automatic retrieval checks the server, not external account installation. No private imports, secrets, new permissions, or model charges. Private access requires authenticated owner isolation, explicit chat-scoped consent, revocable grants, and end-to-end security checks. Provider support varies by account and client.

## Import scope revision
Owner approved backup-only WhatsApp imports on main. The old export app flow, file/paste transfer and notification-listener functionality are retired; the whatsapp-export-version branch remains the restoration point. Existing stored chats are not deleted.
