# Prototype acceptance checks

Not yet executed. Use only fictional or explicitly consented redacted examples.

1. Open Today; verify exactly four main destinations on desktop and mobile. Navigate to Topics within Chats and Settings via the utility link. Verify active navigation, no blank screens and no horizontal overflow.
2. Search Conversations for "probability"; verify only two matching fictional messages. Search nonsense; verify useful empty state.
3. Open Add excerpt; verify the form is hidden by default. Attempt saving without consent (disabled). Enter a redacted fictional excerpt and confirm permission; verify it is searchable, remove it, verify absence.
4. Accept candidate commitment; verify Open. Complete it; expand Task history and verify Completed. Undo; verify Open. Dismiss a candidate only after review.
5. Follow/unfollow topic; verify status and Today count.
6. Use Assistant keyword search; verify actual source text and honest non-AI label. Copy a draft; verify no sending occurs.
7. Theme settings: light, dark, system; review screenshots at 390x844 and 1280x900, visible focus, no horizontal overflow or covered content.
8. Refresh: session excerpts and edits reset; connections remain Not connected.
9. Run npm typecheck, lint, test:unit and build. Add automated browser walkthroughs and authenticated personas in next foundation phase.

10. Verify the compact overview, visible active tabs, neutral reading surfaces, colour contrast, and that the decorative illustration is ignored by assistive technology. Check mobile touch targets and bottom safe-area padding.

Audit follow-up: npm run test:walk runs Playwright against the production build on port 3021. The suite checks navigation, overflow, consent, clearing and refresh, task dismissal/restoration, search and draft editing. All four viewport/theme combinations are configured. Screenshots are uploaded by CI. See docs/AUDIT.md for actual verification status.

Account-mode checks are listed in docs/INFRASTRUCTURE.md. The existing Playwright tests run in default demo mode; a separate test environment with two synthetic accounts is necessary to prove account isolation. No account-mode tests have run yet.
