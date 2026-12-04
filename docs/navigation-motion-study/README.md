# Navigation motion study

The isolated study previews Dear Tomorrow’s unified navigation and burgundy selection. Open `/dev/navigation-motion` from `npm run dev`. The route returns 404 in a production build. The navigation uses fictional account states and simulated destinations in the query string.

## Review the motion

On desktop, choose a navigation label or use Adjacent, Distant, and Rapid clicks. Slow motion plays the most recent transition at one-third speed with Replay. The frame slider lets you examine an individual stage. Narrow screens use a compact menu with immediate selection. The reduced-motion control also demonstrates immediate selection.

The SVG uses independently shaped outlines and tapered ribbons. The body contracts into an approximately 24 px drop, detaches, follows an arc and reaches toward the destination before spreading. An SVG clip exposes warm-white lettering where the ink passes behind each stationary label. A new input can retarget the visible outline and retract the previous tendrils. Layout is measured when choosing a destination or inspecting a frame. A frame loop runs only during a transition.

[Storyboard of the nine sampled frames](storyboard.png)

## Verification

- Tested in the in-app Chromium browser at 320, 390, 768, 820, 1024, 1280, 1440 and 1920 px in both visual account states. After correcting a 320 px collision, the final checks found no horizontal overflow or intersecting header groups.
- Verified adjacent and distant selections, repeated retargeting, browser back and forward, direct query visits, replays, and reduced-motion selection. Checked the mobile menu and account disclosure with the keyboard, including Escape and focus restoration.
- Three measured normal desktop transitions took 792–793 ms. Two samples reported a 6.1 ms p95 frame callback interval and one reported 6.2 ms. A slow replay took 2,373 ms and reported a 6.2 ms p95. These figures measure animation callbacks in the browser used for the study. One 390 px keyboard selection completed in 29 ms including browser automation overhead. A physical phone was outside the test.
- Geometry checks covered exact endpoints, preservation of the interrupted outline, a fully detached mid-flight drop and tendrils in both directions.
- All 104 existing tests, lint, type checking and the optimized build passed. A loopback production server returned 404 for the study.

Visual approval is the next milestone before integration.
