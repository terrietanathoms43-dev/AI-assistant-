# ContextBridge — Product brief

## Mission
Turn conversations the user is authorized to share into searchable context, decisions and next actions. Start with WhatsApp; make future email and other supported channels interchangeable. The initial user is a personal assistant user managing school, projects and commitments.

## Product philosophy
A calm, trustworthy workspace that saves time and improves decisions. It is not a surveillance tool. No hidden monitoring, access to someone else's account, private chat restrictions bypass, or uncontrolled impersonation. The user chooses what to share; participant consent and deletion are central.

## Core experience
- Conversations: browse and search selected, consented messages, with source references and explicit coverage limits.
- Topics: follow a subject within authorized content; distinguish proposals, confirmed decisions and open questions.
- Commitments: surface candidate responsibilities and deadlines for review, then maintain a personal action list.
- Planning: identify unresolved event details and help research them only on request.
- Assistant: retrieve scoped evidence, answer questions and prepare editable response drafts. No automatic sending.
- Integrations: an adapter boundary for messaging sources and scoped agent tools. A supported MCP connection and notifications are future milestones.

## Initial journey
Open the prototype → review the next action → search a fictional conversation → find the evidence → review a task → try a redacted excerpt → clear it. No external service required.

## Design
Follow Apex UI for layout, tokens, typography, reusable components and accessibility. Per owner feedback, use a warmer visual identity: lavender as the brand, restrained mint and peach accents, one small custom illustration on Today, and neutral reading surfaces. Four main destinations only: Today, Chats, Tasks, Assistant. Put topics inside Chats, settings in the utility area, and history or infrequent forms behind disclosure. Avoid clutter, repeated metrics, gradients, and excessive decoration. See docs/DESIGN.md.

## Scope and success
A first working prototype uses synthetic data and explicit local excerpts. Validate legitimate personal WhatsApp access separately before promising live monitoring. Deliver a tested interface, readable code and honest connection states. Later: authentication, secure data persistence, AI adapter, consented messaging integration, proactive reminders, agent gateway, then additional platforms.
