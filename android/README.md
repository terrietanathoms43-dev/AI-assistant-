# Bubbli Android — backup-only companion

Version 0.1.16 (code 17), Android 9+, SDK 35, Java 17. The native reader uses Android's document picker for authorized full CRYPT15 backups and locally authenticates/decrypts with a matching user-entered key. Review selected text messages before transfer directly into the first-party WebView. No clipboard, WhatsApp export share receiver or notification-listener permission. Optional remembered folder, key vault and periodic metadata checks remain available. The backup lab is an isolated testing harness, not a second production app.

The old export workflow is preserved only on the `whatsapp-export-version` branch. The package identity and existing workspace storage remain unchanged. Do not uninstall the old app if it contains data. New downloads are gated until a backup-enabled, compatible signed APK is published. Use consenting fictional test data in CI and on devices; never send keys or private backups to GitHub.

See [backup lab](../docs/WHATSAPP-BACKUP-LAB.md), [release verification](../docs/ANDROID-RELEASE-VERIFICATION.md), and [checklist](../docs/WHATSAPP-BACKUP-CHECKLIST.md). GitHub Actions builds and lints the Android companion and verifies the backup-only manifest; signed publication requires exact-commit CI, compatible certificate and physical-device attestation.
