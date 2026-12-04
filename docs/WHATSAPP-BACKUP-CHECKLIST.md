# WhatsApp backup integration — development checklist

Active branch: main. Preserved fallback: whatsapp-export-version. Owner requested removal of export from active main; fallback branch is preserved. Do not uninstall an existing installation containing local chats. Use a consenting test account and fictional content, never real keys or private backups in GitHub/ChatGPT/Vercel/Supabase.

## A. Compatibility and discovery
- [x] Preserve export branch; move backup development onto main.
- [x] Offline lab with no internet permission, masked input, explicit consent, document picker.
- [x] Authenticated full CRYPT15 decryption with raw 64-hex key, bounded payload and wrong-key/tamper rejection.
- [x] Initial synthetic tests, Android build and lint passed (run 47205893883).
- [x] Implement explicit folder scan and candidate filtering, no persistent permission or background monitoring.
- [x] Verify new folder filter tests in CI (run 47207064150).
- [x] Verify updated Android build and lint (run 47207064150).
- [x] Verify independently sourced sanitized modern full backup, SQLite integrity and core schema in CI (run 47207064150).
- [ ] Real Android device: confirm readable local file, actual matching key, compatibility and limits. Do not change backup protection or delete WhatsApp data merely to test.
- [x] Implement encrypted-only staging, dynamic memory cap up to 64 MiB, expanded database cap 256 MiB, cancellation and disk checks; 25 MiB staging and Android/web workflows passed (47216806941, 47216806954, 47216807042); device tests pending.

## B. Extract and preview
- [x] Implement read-only schema-allowlisted adapter; static SQL executed against independent fixture (run 47207682883).
- [x] Implement local-only chat list with opaque per-session preview IDs; persistent per-account source mapping pending.
- [x] Implement selected text query, direction, timestamp and sender pseudonym; independent schema and fictional populated SQL fixture passed (run 47207682883); device verification pending.
- [x] Implement shared snapshot lock and process-start cleanup, reject failed sidecar cleanup, handle memory failure; final CI/emulator and physical device security verification pending.
- [ ] Test empty chats, groups, unsupported schema, large files, corrupt data, cancellation. Add 25 MiB staging and cancellation test; full decryption and physical device tests remain.
- [x] Implement older text-message history page selection with bounded review; SQL paging and Android build passed (47216806941, 47216806954); physical testing pending.
- [x] Implement individual name lookup through explicitly selected Android phone contact and exact number match; group subject already supported. No broad contact permission; device picker testing pending.
- [x] Implement explicit per-chat selection and bounded preview; integration and device verification pending.

## C. Bubbli integration
- [x] Implement native backup entry point and approved multi-chat direct handoff alongside export; integrated Android build and metadata verification passed (47208523725); device test pending.
- [x] Implement pure workspace batch planning with stable source-scoped IDs and UTC timestamps; unit tests passed; native transfer wired; end-to-end device test pending.
- [x] Implement deterministic source-scoped identity and within-preview deduplication; workspace repeat-import browser test passed (47208660132); updated storage-failure regression passed (47209244169).
- [x] Implement bounded, all-or-nothing state planning without writes; unit and browser tests passed. Device-workspace commit wired; account-mode intentionally blocked until isolation verification. Browser repeat-import verification passed (47208660132); storage-failure regression passed (47209244169), device tests pending.
- [x] Verified backup-derived local search, topics, assistant evidence, deletion and absence of demo API requests (47217635644).

## D. Periodic backup synchronization
- [x] Implement opt-in remembered read-only SAF folder, manual rescans, explicit revocation; actual Android tests pending.
- [ ] Verify folder authorization survives restart and revocation blocks further access on physical device.
- [x] Implement manual entry or explicit device-unlock retrieval of saved key; physical Android verification pending.
- [x] Implement optional credential-gated Android Keystore wrapping after successful verification, and forget key control; physical verification pending.
- [ ] Verify key persistence, cancellation, lock removal, rotation and revocation on device.
- [x] Implement opt-in periodic metadata-only candidate detection and status; manual re-authentication and digest validation before preview already implemented.
- [x] Implement optional generic change notifications, explicit permission, dismissal and cancellation; Android build passed (47217115997), physical verification pending.
- [ ] Verify metadata detection after restart and changes on physical Android; background detection does not prove content changes.
- [x] Implement explicit reviewed refresh-only mode, rejects entire batch if any chat is not already imported or has been removed; unit and browser verification passed (47210344941).
- [x] Implement native JobScheduler periodic metadata checks, approximately six-hour interval, battery constraint and cancellation; device scheduling tests pending. No background decryption or silent imports.
- [x] Implement streamlined foreground refresh: read only currently saved opaque chat IDs from device workspace on explicit user gesture, select newest remembered backup, restrict review to approved chats; all four workflows passed at 213f064 (47217635644, 47217635660, 47217635686, 47217635819); physical device pending.
- [ ] Implement approved-chat incremental unattended background import only after local storage/consent/revocation architecture is verified. Credential unlock and WebView storage cannot be bypassed.
- [ ] Handle missing files, key rotation, cancellation, storage, reboots, duplicate and incremental backup formats separately. Manual folder loss, cancellation and conflicting duplicate handling patched; tests pending.

## E. Release and verification
- [x] Baseline web lint, typecheck, unit tests, production build and full browser regression passed (47208660132); latest pre-key-vault full web suite also passed (47209244169); latest refresh-only web suite passed (47210344941); re-run on final release candidate.
- [x] Add native Android emulator instrumentation for database schema, pagination and fail-closed missing grant; native Android 35 emulator passed (47217635819).
- [ ] Android lint, decryption and extraction fixtures, physical device install and upgrade, retention and permission tests.
- [x] Implement non-debuggable signed release workflow with exact-commit CI checks, physical-device attestation, monotonic version and published-signer compatibility gates. Automated gate tests pending.
- [ ] Privately provision matching permanent signing key and verify signed upgrade on actual Android; do not publish if previous certificate cannot be matched.
- [x] Verify Vercel production deployment READY (f16b36d), update API HTTP 200 retaining 0.1.14, rollback candidates available, export fallback preserved, Supabase public table RLS enabled and zero current advisor warnings.
- [ ] Verify account isolation end-to-end and exercise rollback in a safe test environment.
- [ ] Update documentation and approve release only after evidence.

Do not mark a test complete merely because code has been committed.

- [x] Remove export UI, native share receiver and old signal workflow from main; retain existing workspace storage and fallback branch. Backup-only candidate build and physical verification pending.

- [x] Simplify import UI into connect, unlock and choose chats. Alphanumeric raw key, explicit show/hide, advanced options collapsed, immediate review after selection within the foreground key session. Mixed-case hexadecimal parser regression added. Physical confirmation pending.

## Backup protection compatibility
- [x] Simplified raw-key import is the default again at the owner's request. Explain unsupported password/passkey formats in key help instead of requiring a separate protection-choice screen.
- [ ] Official supported WhatsApp passkey-to-backup decryption integration. No public supported handoff identified; blocked. Do not request phone PIN directly, impersonate WhatsApp or weaken protection. Android device credentials may unlock only a Bubbli-owned previously saved key.
- [ ] Verify the existing simplified 0.1.18 APK with the owner's matching encryption key on the physical device. Keep the current APK rather than requiring another installation for the removed choice screen.

## Real-device feedback: unclear result after key entry
- [x] Distinguish backup discovered, key authenticated, database opened, chat selection and import acknowledgment. Add non-sensitive error categories and dialog; defer unlock callback until foreground and reviewed transfer until update gate is current.
- [ ] Verify real backup and key on user's device; obtain only the visible error code, never a key or backup.

## Device-reported DB-01
- [x] User confirmed key authentication and successful decryption on a real backup.
- [x] Check relevant ordinary tables, tolerate absent optional sender metadata, and report fixed schema/connection/integrity/query codes without private content.
- [ ] Confirm real-device conversation listing and approved import with the updated reader; precise cause of DB-01 not established.

## Real-device conversation discovery
- [x] User confirmed actual backup conversation list and group subjects displayed.
- [x] Remove raw IDs from chat picker; use group subjects, available linked display names, optional explicit phone-contact lookup and a readable fallback. Correct password input variation and apply masking after single-line configuration.
- [ ] Confirm actual contact matches, hidden-by-default key and full import on device.

## Device-reported SIZE-01 after conversation selection
- [x] Reuse foreground authenticated private SQLite snapshot; never reread encrypted backup for selection. Clear on stop, cancellation, import and process startup.
- [x] Raise selection to 50 chats; size-bound actual reviewed page and improve exact country-aware saved-name matching.
- [ ] Verify real-device selection and completed import; unmatched names may remain. Full history and unlimited chats still require storage architecture work.

## Saved-key refresh and Add Chats
- [x] Searchable new-chat picker, excluding existing selected IDs when added from the workspace.
- [x] Opt-in automatic foreground refresh after app opening with saved credential-protected key, scoped to up to 50 currently selected chats; acknowledge only after web storage accepts the batch.
- [ ] Real-device verification. Android may require PIN; closed-app background detection is still metadata-only. Latest bounded text page only, not full history.

## Retain information during updates
- [x] Preserve app data on normal Android upgrades by retaining application ID, signer, WebView origin, local storage keys and Android Keystore aliases; no data clearing during UI releases.
- [ ] Provision a permanent release signing certificate in repository secrets BUBBLI_SIGNING_KEYSTORE_BASE64, BUBBLI_SIGNING_STORE_PASSWORD, BUBBLI_SIGNING_KEY_ALIAS and BUBBLI_SIGNING_KEY_PASSWORD through the owner's private settings. Do not expose private keys or use a public/debug key.
- [ ] Verify exact package and signer against the intended update channel; test in-place update with synthetic saved chats, assistant history, preferences, backup folder grant and key. Prior isolated trial builds cannot be upgraded with a newly generated signer. Keep them installed.
- [ ] Consider explicit encrypted portable recovery for moving between incompatible installations; never sync WhatsApp key or chat data automatically to a server.
- Web-only layout releases require no APK reinstall.
