# Navigation motion study

The isolated study previews Dear Tomorrow’s unified navigation and burgundy selection. Open `/dev/navigation-motion` from `npm run dev`. The route returns 404 in a production build. The navigation uses fictional account states and simulated destinations in the query string.

## Review the motion

On desktop, choose a navigation label or use Adjacent, Distant, and Rapid clicks. Slow motion plays the most recent transition at one-third speed with Replay. The frame slider lets you examine an individual stage. Narrow screens use a compact menu with immediate selection. The reduced-motion control also demonstrates immediate selection.

The solid burgundy capsule shrinks into a 24 px circle. The circle glides beneath the labels and expands around the next label. The SVG clip keeps the labels stationary and changes the text color where the shape crosses it. Rapid selections continue from the shape on screen.

[Storyboard of the five sampled frames](storyboard.png)

## Verification

- Tested in the in-app Chromium browser at 320, 390, 768, 820, 1024, 1280, 1440 and 1920 px in both visual account states. After correcting a 320 px collision, the final checks found no horizontal overflow or intersecting header groups.
- Verified adjacent and distant selections, repeated retargeting, browser back and forward, direct query visits, replays, and reduced-motion selection. Checked the mobile menu and account disclosure with the keyboard, including Escape and focus restoration.
- The 650 ms round-ball transition completed in 662 ms in one desktop Chromium run. The p95 frame callback interval was 6.2 ms. The simplified version passed rapid-selection and reduced-motion browser checks.
- Geometry checks confirmed a 24 px circle throughout the glide, reversed transitions, and preservation of the visible shape on retarget.
- All 104 existing tests, lint, type checking and the optimized build passed. The initial study build returned 404 for the route on a loopback production server.

Visual approval is the next milestone before integration.
