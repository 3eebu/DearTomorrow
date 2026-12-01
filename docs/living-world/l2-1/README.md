# Living World L2.1 · Cinematic artistic refinement

Development is paused indefinitely. See the [archival handover](../archive/README.md) for the frozen tags and reproduction instructions.

[Open the local room](http://127.0.0.1:3174/lab/living-world/reconstruction) · [Approved illustration, L2 and L2.1](evidence/visual-comparison.jpg) · [Original and L2.1 at full width](evidence/comparison.jpg)

![Refined sunset reading nook](evidence/02-assembled.jpg)

## Artwork and lighting

The alpine silhouette now uses a wider, more layered painted ridge. The highest peak stays to the right. Further ridges and clouds have less contrast, and light valley haze separates the snow line from the lake and foreground. The softly painted foreground foliage replaces the blue-edged sprig near the desk.

The curtain has newly painted folds and embroidery. The chair shawl now uses an **820 × 1485** texture for each of its two registered passes, up from **228 × 324**. The shawl and tassels remain independently controllable. The textile master and the rendered close-up preserve the weave and stitches at inspection scale. [Chair and shawl](evidence/closeup-chair.jpg) · [Isolated shawl](evidence/closeup-shawl.jpg) · [Window and mountain valley](evidence/closeup-mountains.jpg)

The room uses a shared dusk grade, with sun projections masked to receiving surfaces. The desk, wall, carpet and cabinetry receive their own portion of the same light. Local highlights pick up the curtains, cats, flowers and vessels. Wall photographs and frames cast small separate shadows. The rug and cats have contact shadows, and stronger lantern light draws attention to the upper shelf. The 31 independent books fill more of their wells, with width still driven by the individual book and placement limited by shelf capacity. [Bookcase close-up](evidence/closeup-bookcase.jpg) · [Hearth cat and cabinet close-up](evidence/closeup-hearth.jpg)

The approved illustration still has stronger hand-painted contact and cast shadows through the entire room, especially around the view from the window and the right-hand furniture. Its bookcase has a more pronounced oblique perspective. L2.1 keeps the existing authored furniture perspective and uses painted lighting and shadow passes. The side-by-side is the visual approval reference.

## Modular scene and regression

- All 204 Studio entries passed independent removal and restoration. The test checks actual draw entries and the drawing order after restoration. [Desktop log](evidence/desktop.json) · [Empty architecture](evidence/03-empty-architecture.jpg)
- All 31 books remain separate. Edge and WebKit confirmed moving an upright book, pulling it forward, and moving a horizontal book to an upright shelf and back. [Empty shelf](evidence/06-empty-shelf.jpg)
- The chest, gift, drawers and cabinets keep the same component ownership and study poses. Opening a single cabinet leaves its neighbors closed. Flower and vase swaps, cat selection, object categories, reduced-motion mode and keyboard return passed. No uncaught page errors or private-space requests appeared in the test runs. [Chest](evidence/14-storage.jpg) · [Independent drawer](evidence/14a-open-drawer.jpg) · [Single open cabinet](evidence/14b-open-cabinet.jpg) · [Room without cats](evidence/09-no-cats.jpg) · [Studio](evidence/inspector.jpg)
- The [desktop](evidence/15-immersive.jpg), [tablet](evidence/tablet-immersive.jpg), [Edge phone](evidence/phone-immersive.jpg) and [WebKit phone](evidence/webkit-phone-immersive.jpg) are browser captures. The five close-ups are 1920 × 1080 captures.

## Camera investigation

The SVG needs to composite the detailed room, clipping masks and shadows during camera movement. On narrow WebKit viewports, the room prepares one 1670 × 941 canvas from the current scene for use during a camera transition. The live SVG resumes after the transition. Opens, visibility changes and arrangement edits invalidate the frame. The inspector, isolation mode, reduced-motion mode and a failed capture all use the live scene directly. This is a temporary camera optimization. The artwork and interaction model remain independent.

Five matched touch transitions at 390 × 844 on Windows Playwright WebKit 26.5 measured a p95 frame interval of **53 ms with live SVG and 21 ms with the cache**. The share of intervals longer than 33.34 ms fell from 46.2% to 3.5%. The same build and artwork were used in both runs. A separate room regression run recorded 30 ms p95 and one long interval in its 72-frame sample. The captured cache and live frames at the same camera position differed by a mean of 1.56 intensity levels per RGB channel on the 0–255 scale. These numbers measure animation callbacks in emulation. Physical Safari hardware remains unmeasured. [A/B data](evidence/webkit-cache-ab.json) · [Cached frame](evidence/webkit-during-travel.jpg) · [Live SVG at the same position](evidence/webkit-live-at-same-position.jpg)

| Browser and viewport | Cold / reload to decoded artwork | Camera interval median / p95 | Intervals over 33.34 ms |
| --- | ---: | ---: | ---: |
| [Edge desktop 1440 × 810](evidence/desktop.json) | 609 / 481 ms | 6.1 / 9 ms | 2 of 72 |
| [Edge tablet 820 × 1180](evidence/tablet.json) | 623 / 568 ms | 6.1 / 6.3 ms | 0 of 72 |
| [Edge phone 390 × 844](evidence/phone.json) | 593 / 548 ms | 6.1 / 6.1 ms | 0 of 72 |
| [WebKit phone 390 × 844](evidence/webkit-phone.json) | 1041 / 322 ms | 16 / 30 ms | 1 of 72 |

The 122 default texture URLs supplied **5,447,474 encoded bytes**, up from 4,680,588 in L2. A decoded RGBA copy is estimated at **93.16 MiB**, up from 79.66 MiB. The single WebKit canvas adds roughly 6 MiB at its allocated dimensions. Compositor copies and GPU memory were outside this measurement.

## Source and reproduction

The four new artwork masters were generated with the built-in image generation tool using the approved reading nook as the visual reference. The prompts requested:

- A transparent full-length ivory shawl with an arched drape, botanical embroidery, a pointed hem, individual tassels and light from the upper left.
- A wide isolated blue-grey alpine massif with the highest peak right of center, apricot-lit snowy ridges and transparent sky.
- A transparent foreground sprig of softly focused golden and olive leaves with a few coral blossoms.
- A transparent linen curtain pulled to the right, with terracotta embroidered sprigs and golden translucent folds. The rope and tassel are separate.

[Lossless masters](../../../art/living-world/l2) · [Texture exporter](../../../scripts/living-world-l2/paint.cjs) · [Scene and compositor](../../../src/components/living-world/l2) · [L2 baseline and original asset manifest](../l2/README.md)

From the R&D worktree, run `npm run dev -- --hostname 127.0.0.1 --port 3174`. Set `ROOM_EVIDENCE=docs/living-world/l2-1/evidence` in the shell before running `node scripts/living-world-l2/review.cjs` and `node scripts/living-world-l2/webkit-camera.cjs` with Playwright and its browser engines available. Set `ROOM_PLAYWRIGHT` if Playwright lives outside the repository. [Browser review script](../../../scripts/living-world-l2/review.cjs) · [WebKit comparison](../../../scripts/living-world-l2/webkit-camera.cjs)

All 109 repository tests passed, along with ESLint, TypeScript and the production build. The local development route returned HTTP 200 with the refined artwork. An optimized local server returned 404 for the research route and 200 for `/memory-books`.

L2.1 is ready for visual approval on the research branch.
