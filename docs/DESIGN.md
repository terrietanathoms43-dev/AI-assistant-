# Bubbli visual identity, approved 2026-12-01

The approved four-screen Bubbli concept is the canonical visual direction. Recreate its friendly speech-bubble mascot, whisper-light chat doodles, lavender surfaces, small hearts, sparkles, paper planes and rounded conversation cards. Playful and youthful, still professional. Restrained accents, neutral reading surfaces, no false connection states.

## Apex structure retained
Geist Sans and Geist Mono, page title 20px mobile/24px desktop semibold, panel heading 14px semibold, body and conversational text 14px or larger, dense row title 13px, secondary text 12px, nothing below 11px. Retain the 4px spacing rhythm, 240px desktop sidebar, 1200px content width, 44px mobile controls, four destinations, safe areas, visible focus, light and dark themes. Topics belongs within Chats, Settings is secondary. Use progressive disclosure and one primary action per region.

## Approved brand exception
Bubbli intentionally departs from Apex's monochrome-only surface and 10px corner guidance: pale lavender backgrounds, sparse low-opacity motifs, shared mascot and restrained pastels. Use shared tokens and reusable components, not arbitrary colors. Decorative assets are noninteractive and hidden from assistive technology. Keep strong contrast and avoid heavy shadows and unnecessary animation.

## Voice
Use friendly natural sentences, with commas or periods where appropriate rather than unnecessary em or en dashes. Preserve source messages and technical identifiers unchanged. Never advertise unimplemented functionality.

## Consistency
Display brand is Bubbli. Keep repository, deployment URL, Android package, deep-link scheme, database identifiers and permissions stable. Use the shared shell, page headers, panel headings, empty states, chat wallpaper, illustrated hero and mascot for future screens.

## Verification
Review 390x844 and 1280x900 screenshots in both web themes. Confirm contrast, focus, no clipping or horizontal overflow, no bottom-tab overlap and original workflows. Review the native Android companion separately on a device. Concept approval and code commits do not establish pixel-exact parity or successful runtime verification. No task-management feature. No unapproved data collection.

## Assistant chat history
Keep chat history collapsed by default, with an always available toggle in the assistant header. On narrow screens use a modal left-side drawer with a backdrop, a visible close button, keyboard dismissal and scrollable history. Selecting or creating a chat closes the mobile drawer. Desktop history is a collapsible 240px side panel and the chat expands when it closes. Keep the composer and current conversation intact when toggling. Retain the Bubbli mascot, doodles, readable type and minimum 44px touch targets.

## Illustrated reference details
The laptop girl with purple hair, bun, lavender laptop and heart mug is a recurring brand illustration, not a generic mascot replacement. Use the shared LaptopGirl on Overview and the Settings/download entry points, RobotArt on Connections, CloudArt on Chats and the assistant history drawer. Overview has three rounded functional quick links. Keep this artwork separate from readable text and functional controls, with scalable SVG and shared surface tokens. The vector artwork is an adaptation of the approved concept, not a pixel-identical crop. No fake unread counters, profile features, connection statuses, or new data permissions.

APK download branding: new preview assets use `Bubbli-Android-preview.apk`. The release lookup accepts the legacy filename during transition. Preserve package identity and deep links.

## Shared appearance
The web app passes only its selected light, dark or system theme on the explicit Android import link. The companion validates the exact route and theme value and stores only the appearance preference locally, using the matching day/night Android resources. Direct launch uses the last received preference (system on a fresh installation). Settings provides an explicit open-companion action. No background synchronization, conversation data in links, or additional permissions. Confirm the native theme on both light and dark system configurations and on relaunch; an unfinished import may need to be shared again after a theme-triggered recreation.

## Task 1, approved Overview hero
Implement the approved reference directly: remove the extra boxed Overview header visually (retain its accessible heading), use the supplied laptop girl extracted from the approved mockup as a transparent decorative asset, bold violet Stay in the loop heading, soft two-layer clouds, lavender gradients and three rounded quick-action cards. Import routes to Chats, assistant opens its normal interface, summaries prefill an editable local recap prompt; no AI processing is implied or triggered automatically. Existing conversation evidence and navigation remain. Recent cards use existing timestamps and previews, with no invented unread counts or categories. Both themes use readable tokens. The source screenshot is low resolution, so the extracted artwork has limited native resolution; visual parity must be assessed with actual viewport screenshots.

## Task 2, approved Chats screen
Compact illustrated heading with dotted path, prominent green WhatsApp import pill, rounded filter chips, pastel category avatars, real previews and source timestamps. Filters operate on explicit sample categories and user-assigned categories for selected chats; uncategorized chats are not classified from private content. Additional categories are available from the chevron. Tapping a row selects the existing evidence view and scrolls to it. The file fallback and theme-aware companion launch are unchanged. No invented WhatsApp unread counts, contact photos or live synchronization; sample data and shared message counts are identified. Local category assignments survive navigation but not refresh. Visual comparison and device import remain verification gates.

## Task 1.1, crisp hero artwork
Replace the low-resolution extracted WebP with a true transparent vector redraw in public/bubbli-hero-girl-vector.svg. Preserve the reference composition: purple hair and bun, closed-eye expression, hand supporting chin, lavender laptop, green conversation bubble, pink heart mug and floating decorations. Use native vector paths and gradients rather than embedding a raster in an SVG wrapper. Keep the existing hero proportions, readable real text, cloud layers, responsive behavior and both themes. This is a close redraw, not pixel-identical original artwork; check the rendered illustration on a phone before accepting visual parity.

## Task 3, approved Assistant layout
Use one compact assistant header (accessible page heading retained), name and sparkle, a collapsible desktop sidebar and modal mobile drawer. Search history titles, list actual session threads, show current selection, place the New chat pill beneath a crisp vector cloud. No invented dates or persistent-history claims. Main conversation title and scoped chat tag, lavender user bubbles, white assistant bubbles, visibly distinct local recap and expandable source cards using actual evidence. The composer is anchored within the scrollable chat panel, with a plus control that focuses the conversation picker, native text input, decorative sparkle and round send control. Quick prompts only prefill editable text. Keep existing rename, delete, draft review, local evidence retrieval and sharing behavior. Maintain readable text, day/night surfaces and 44px controls. No new model calls or data transmission. Verify phone keyboard, scrolling, desktop collapse and both themes before claiming full parity.

## Task 4, approved Connections layout
Use the compact Connections heading, vector robot, subtle dotted lines and sparkle. Put the four provider cards first, with mint, peach, blue and lavender accents, recognizable provider-themed vector symbols (not official logos), readable descriptions, honest not-connected status pills and rounded setup actions. Keep all existing sample MCP/REST setup, copy, provider launch and server retrieval checks. Show sample test results separately from provider connection status. Add the expandable quick comparison with existing setup guidance, cloud art, WhatsApp source link and privacy disclosure. At narrow widths wrap card actions rather than shrinking text. No new credentials, private-data transmission, connector installation claims or live sync. Confirm responsive screenshots and browser interactions before claiming final visual parity.

## Task 5: Settings
Use the crisp laptop-girl vector, lavender header, real workspace state, illustrated light/dark/system theme choices, assistant name settings, local chat counts and confirmation before clearing local data. Preserve workspace label saving and sign-out in account mode, plus theme-aware Android launch. No invented account or support service and no new conversation storage. Test both themes, mobile layout and account mode before claiming full parity.

## Task 6: Android companion download information
Use the crisp headphone mascot and cloud artwork, a lavender hero, a rounded app information card with actual release filename, size and optional checksum, and a clearly labeled developer-preview state. Keep the existing validated release lookup. Explain the separation of browser and Android sessions and retain the normal device-security warning. Provide functional Settings and Chats navigation, and a clear unavailable state. No claims of production signing, app-store distribution or verified on-device import. Verify both themes and small-screen layout before accepting visual parity.
