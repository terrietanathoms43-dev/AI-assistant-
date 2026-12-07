# Dot integration pilot

## Current behavior
The Connections screen offers a dedicated ChatGPT Dot setup using the public /agent-preview page. The page is server rendered from the same fictional catalog as /api/mcp-demo and /api/agent-demo. It has no account, backup, local workspace or imported-chat access. The user can copy a test request and open Dots. A successful answer about Thursday at 2 PM and the undecided venue verifies the Dot can browse sample context; it does not confirm a private connection. No agent identity, token, connection state or message permissions are created.

## Direct MCP eligibility
See https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt and https://help.openai.com/en/articles/20001530-getting-started-with-your-dot. Custom MCP availability is plan-dependent and setup is on web; Dot support must be separately tested. Do not label a provider connected on a local server test.

## Private access gates
1. Confirm supported Dot transport in the owner's account using fictional data.
2. Design authenticated owner-specific, read-only grants keyed to stable chat IDs. Explicitly select chats and time range, expire and revoke access, avoid message contents in logs, and do not share recovery passphrases or WhatsApp keys.
3. Keep current encrypted backups independent. Any new sharing storage requires a dedicated threat model, retention/deletion and two-account isolation tests; don't silently upload plaintext or decrypt all archives on behalf of agents.
4. Validate denial for unsigned requests, other accounts, unselected chats, expired/revoked grants and injection attempts. Use only synthetic data until these checks pass.
5. Confirm actual agent access, and show truthful connection status and disconnect controls. No automatic WhatsApp sending or TrackWise changes in this pilot.

## Verification
Run typecheck, lint, unit tests, build and browser walkthrough (both themes, mobile and desktop) via existing CI. The added Playwright test checks the Dot setup and sample page. Actual Dot browser testing requires the user to run the copied request. Do not merge or deploy before verification.
