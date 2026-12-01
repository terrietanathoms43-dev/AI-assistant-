# ContextBridge Android companion

First device-side iteration. A native Java Android app, SDK 35, AGP 8.9.2, Gradle 8.11.1 and JDK 17. No local Android Studio requirement. GitHub Actions workflow android-companion.yml builds and lints the debug APK and runs pure Java boundary checks. The artifact is a development build, not a production store release. No keys or cloud services required.

## Current scope

- Android Sharesheet receives short explicitly shared text; the user reviews it, copies it voluntarily and may paste it into the web application's local excerpt form.
- Optional Android notification listener detects supported personal WhatsApp conversation notification events. It only reads a conversation shortcut ID and displayed title, never the notification message body. It ignores other packages and summary notifications. Titles are unverified notification labels and may not match saved contact names. No historical notification scan, no chat scraping, no contact access, no automatic send.
- Explicit 15-minute session, with chat selection and count-only updates. Stop, deselect or let the session expire to clear the corresponding state. All data stays in process memory. No Internet permission, server integration, storage, background upload or notification content persistence. It is not continuous message synchronization.
- Device permission is optional and broader than our narrow code filter; explain this before granting. If Android denies notification access, leave the protection in place and use the share feature. Use a fictional or consented redacted example only. Do not use real private messages before the account/consent security gates pass.

## Build and verification

Open the Android companion Actions workflow and inspect its completed run before downloading an APK. Run the Java assertions, Gradle build and lint, and verify on a supported Android phone. Confirm stop/expiry, duplicate labels, unsupported notifications and no networking. Real device behavior and notification shortcut availability vary; not yet verified.

References:
- https://developer.android.com/reference/android/service/notification/NotificationListenerService
- https://developer.android.com/develop/ui/compose/sharing/receive
- https://developer.android.com/build/releases/agp-8-9-0-release-notes

## Direct user-shared history
Choose Export chat without media in WhatsApp and select ContextBridge if its text-file share target is offered. Select the original date order and local start/end time, then review the bounded matching text in the native app. Only a temporary, explicitly granted content URI is accepted; no filesystem or network permission. This is a native local preview, not automatic historical access, web-dashboard transfer, or persistent synchronization. WhatsApp share format and device behavior must be verified; unsupported ZIP or media files are not accepted. The web importer independently supports the same date range for local text file intake.

After reviewing a consented/redacted date range, explicitly save the resulting text with Android's document picker and import it into the web Chats screen. This is a user-controlled local handoff, not automatic synchronization. The temporary file is not encrypted by ContextBridge and must be deleted when no longer needed. No new Android permissions.

## App-first import (supersedes the file-picker handoff)
Choose the range in ContextBridge, confirm permission, tap Continue to WhatsApp, select the desired chat and use WhatsApp's supported Export chat without media / Share to ContextBridge. The Android activity retains the requested range (no message content in saved state), receives the shared content URI, and previews only matching records. Confirm the saved chat label and import into the local searchable conversation session. No intermediate saved file is required. The current native session retains one imported conversation; importing another replaces it. No automatic web transfer, external agent sharing, background history access, or extra storage permission. WhatsApp still requires the user to authorize its export/share action.

The web Chats screen now opens the native import form through a package-targeted browser intent (`contextbridge://import/`). The updated APK must be installed; unsupported browsers or missing apps may not open it. Only the import form opens, never an automatic share or permissions grant.

Users can use the ContextBridge /download page instead of visiting Actions. A separate main-branch workflow job publishes a versioned developer preview after build/lint/assertion checks. The web page confirms the asset exists before displaying a direct download. Debug signatures are not a stable production update mechanism. Never bypass device security checks.

### Explicit share handoff
Opening a WhatsApp chat does not deliver its history to another app. The import screen explains the supported share steps before launching WhatsApp and shows a waiting state until shared content is received. The receiver accepts a single text/plain content URI through EXTRA_STREAM or ClipData, including a single-file SEND_MULTIPLE intent; it rejects multiple files and non-content URIs. It does not request access to WhatsApp internal data. Verify with one fictional or consented redacted conversation on-device; selecting a conversation alone must not import anything.

## Preview 0.1.1
Explicit sharing now recognizes text/plain, ZIP and binary document labels. The app validates the content as UTF-8 text or an archive containing exactly one text entry. No archive extraction to disk; 2 MB input and expanded-text caps; 100 message preview cap. Inline text is supported in the requested import flow. The user may adjust date format and range after handoff. Clear errors distinguish missing, unreadable and unmatched history. No extra device permissions, networking, or automated retrieval. Device validation remains required.

## APK branding
New Android preview releases publish `Bubbli-Android-preview.apk` and its SHA-256 checksum. The web download page recognizes both the new and legacy filenames while publication transitions. The Android package ID, deep-link scheme and signing configuration are unchanged. Preview status and installation security checks still apply.
