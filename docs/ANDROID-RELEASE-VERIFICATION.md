# Companion release and physical-device verification

The production export APK remains available. Development candidates are CI artifacts, not automatically published. Do not uninstall an older APK that has local conversations. A new signing key cannot make an upgrade compatible with an existing differently signed APK.

## Secure signing setup

Repository owner: create or locate the permanent Android signing keystore on a trusted device. Keep its original copy and recovery material private and backed up. Configure the repository Actions secrets using GitHub's secure UI (not a chat, commit, issue, or workflow log):
- BUBBLI_SIGNING_KEYSTORE_BASE64
- BUBBLI_SIGNING_STORE_PASSWORD
- BUBBLI_SIGNING_KEY_ALIAS
- BUBBLI_SIGNING_KEY_PASSWORD

The signed preview workflow is deliberately manual. Check the candidate APK signer SHA-256 against the currently installed APK signer before an upgrade. If different, stop: use a separate test installation/device, do not uninstall or overwrite an existing workspace. A future app-local export/recovery migration needs explicit verification. Never bypass Android signing verification.

## Device test matrix

Use a consenting test account and fictional conversations. Test file and folder picker on the actual Android version, including revocation and restart; incorrect and matching keys; key unlock/cancel, forget, device lock removal; individual/group names and older pages; bulk reviewed imports, repeat refresh, removed chats and storage exhaustion; background metadata checks and notification opt-in/off; app lifecycle and upgrade retention. Test both same-key and changed-key backups without weakening WhatsApp backup protection. Verify signed version metadata and download checksum, web account isolation, rollback route and unchanged export branch. Publish only after every required gate passes.
