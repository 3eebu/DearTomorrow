# Navigation motion study

The isolated study previews Dear Tomorrow’s unified navigation and burgundy selection. Open `/dev/navigation-motion` from `npm run dev`. The route returns 404 in a production build. The navigation uses fictional account states and simulated destinations in the query string.

## Review the motion

On desktop, choose a navigation label or use Adjacent, Distant, and Rapid clicks. Slow motion plays the most recent transition at one-third speed with Replay. The frame slider lets you examine an individual stage. Narrow screens use a compact menu with immediate selection. The reduced-motion control also demonstrates immediate selection.

The SVG outline stretches into three rounded drips of different lengths. They gather into an approximately 24 px drop that glides beneath the labels. The destination plays the same shape change in reverse, spreading around its label as the drips pull back in. An SVG clip exposes warm-white lettering where the ink passes behind each stationary label. A new input retargets the visible outline. Layout is measured when choosing a destination or inspecting a frame. A frame loop runs only during a transition.

[Storyboard of the nine sampled frames](storyboard.png)

## Verification

- Tested in the in-app Chromium browser at 320, 390, 768, 820, 1024, 1280, 1440 and 1920 px in both visual account states. After correcting a 320 px collision, the final checks found no horizontal overflow or intersecting header groups.
- Verified adjacent and distant selections, repeated retargeting, browser back and forward, direct query visits, replays, and reduced-motion selection. Checked the mobile menu and account disclosure with the keyboard, including Escape and focus restoration.
- The revised 820 ms transition completed in 825 ms in one desktop Chromium run. The p95 frame callback interval was 6.2 ms. The revised animation also passed the rapid-click and reduced-motion checks, and the 390 px menu selected a destination without overflow.
- Geometry checks covered continuous phase boundaries, identical release and arrival shapes in reverse, a fully detached mid-flight drop, and preservation of the visible outline on retarget.
- All 104 existing tests, lint, type checking and the optimized build passed. The initial study build returned 404 for the route on a loopback production server.

Visual approval is the next milestone before integration.
