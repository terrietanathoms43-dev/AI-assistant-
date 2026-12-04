# Bubbli

A Slack-style conversation intelligence layer for WhatsApp and external AI agents, built using Apex standards. Not a task manager or replacement messaging app.

## Run locally

Requires Node.js 22 or later.
```sh
npm install
npm run dev
```
Open http://localhost:3021. The app uses explicitly approved imports and redacted excerpts saved in browser-local storage. The Android companion transfers reviewed text from an authorized encrypted WhatsApp backup directly to its embedded Bubbli workspace without clipboard or paste. Saved conversations remain on that device/profile; clearing app or browser data can remove them. No live WhatsApp account synchronization or external AI provider is enabled.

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

See [infrastructure setup](docs/INFRASTRUCTURE.md). Account mode adds sign-in/sign-out and a user-owned workspace label after a dedicated Supabase project is configured. It does not enable live WhatsApp or server-side conversation storage. Do not use real data until isolation tests pass.

Navigation: Overview, Chats, Assistant, Connections. Connections exposes a fictional-data demo API and MCP endpoint; private-chat access by external AI agents and live personal WhatsApp synchronization are not enabled.

Bubbli is the approved display brand. The Android package and deployment URL remain unchanged. The backup-only deep link replaces the old export entry point.

## Android release readiness

The update endpoint requires APK version, SHA-256 and signing certificate metadata generated from a verified build. Compatible in-place updates require the same privately managed signing key on every release. Preview debug signing is not a production signing solution. A physical Android upgrade and saved-chat retention test is required before production approval.

The active main branch is backup-only. The previous implementation is recoverable from `whatsapp-export-version`. Version 0.1.16 requires a compatible full CRYPT15 file and its matching key; no unattended message import. The older APK is not offered for new downloads.

## Encrypted account backups
Signed-in users can explicitly save or restore an encrypted workspace snapshot in Settings, including a copy of their existing device workspace. Backups use browser AES-GCM and a separate PBKDF2-derived passphrase, account-specific authenticated data, owner-scoped RLS, and revision checks. No WhatsApp keys, folder grants, or plaintext conversation data are uploaded. After one-time recovery passphrase setup per device, backups run automatically on workspace changes while Bubbli is open; offline changes retry on reconnect. A nonextractable derived key is retained in device IndexedDB, not the passphrase. Concurrent cloud revisions require explicit recovery rather than silently overwriting. Apply `db/account-backups.sql` to the dedicated account database before use. Test with synthetic data before production use. Never uninstall an existing APK until a compatible upgrade or recovery has been verified.
