# ContextBridge — UX and visual direction

Owner feedback (2026-12-01): prioritize friendliness, simplicity, more colour and small charming visual details without making the interface feel crowded or generically AI-generated.

## Navigation
Four primary destinations across breakpoints: Overview, Chats, Assistant, Connections. Topics is a contextual view of Chats; settings is secondary utility navigation. Keep existing URLs. A future feature must first fit an existing destination; a new top-level tab requires a clear user journey that cannot fit one of the four.

## Hierarchy and progressive disclosure
One dominant action per visible region. Overview starts with a conversation intelligence entry point, followed by compact conversation counts and evidence highlights. Hide the excerpt-entry form until requested. Never hide essential evidence, privacy notices, or connection failures. Empty states must offer clear next steps where appropriate. Use plain-language labels and avoid unnecessary product jargon.

## Visual identity
Lavender/violet primary; soft mint and peach supporting accents for small icons and illustrations. Reserve strong status colours for real statuses. Reading panels remain neutral. Use a custom conversation mark and a small editorial illustration on Overview; decorative SVG is hidden from assistive technology. No gradients, oversized typography, heavy card shadows, rainbow layouts or decorative elements repeated on every screen.

The above intentionally adapts Apex UI's monochrome-first guidance at the owner's request. Retain Apex typography, spacing, semantic tokens, focus styles, 240px desktop sidebar, 1200px content width, mobile safe areas, and reusable components. Light and dark palettes live in app/globals.css.

## Done criteria
At 390x844 and 1280x900, in both themes: four primary destinations are visible, all routes accessible, text contrast and focus indicators work, no horizontal scroll or content hidden by the bottom bar, no unnecessary competing actions, and secondary forms/history open and close predictably. Review actual screenshots and complete the walkthrough before calling a redesign verified.

Selected chats live within Chats, not a new navigation destination. Show the supplied saved name rather than a phone number; labels are editable, not identities. Clearly distinguish sample evidence, locally selected chats and actual connected sources. Selection and removal must be explicit. Never imply a manual selection establishes WhatsApp access.

Product direction supersedes task management: no task creation, task lists, or deadlines in ContextBridge. Connections is a primary destination; external agents own downstream productivity workflows.
