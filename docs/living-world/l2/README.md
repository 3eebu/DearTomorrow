# Living World L2 · The reading nook

The [L2.1 cinematic refinement](../l2-1/README.md) compares this baseline against the approved illustration and current room.

[Open the local room](http://127.0.0.1:3174/lab/living-world/reconstruction) · [Original and reconstruction side by side](evidence/comparison.jpg) · [Asset manifest](../asset-manifest.tsv)

The room opens in an immersive view. In **Room Studio → Room view → Empty bookshelf**, remove the books and inspect the bare walnut backing and three boards. Restore the complete room, select **Rose Almanac**, move it from the lower stack to the middle shelf, and pull it forward. The same fictional volume keeps its binding and title in both positions. Choose **Storage parts** to inspect the open chest, or select one cabinet in the object list and open it on its own.

![The fully assembled reading nook](evidence/02-assembled.jpg)

## Visual review

| Evidence | Evidence |
| --- | --- |
| [1. Approved illustration](evidence/01-original.jpg) | [2. Assembled room](evidence/02-assembled.jpg) |
| [3. Empty architectural shell](evidence/03-empty-architecture.jpg) | [4. Furniture and clean surfaces](evidence/04-furniture.jpg) |
| [5. Chair removed](evidence/05-no-chair.jpg) | [6. Empty bookcase](evidence/06-empty-shelf.jpg) |
| [7. Cleared desktop](evidence/07-bare-desk.jpg) | [8. Bare window bench](evidence/08-bare-bench.jpg) |
| [9. Both cats removed](evidence/09-no-cats.jpg) | [10. Window landscape](evidence/10-outdoors.jpg) and [individual layers](evidence/10a-landscape-layers.jpg) |
| [11. Without curtains](evidence/11-no-curtain.jpg) | [12. Without rugs](evidence/12-no-rugs.jpg) |
| [13. Desk flowers](evidence/13-flowers.jpg) and [separate stems and vessels](evidence/13a-vessels-and-stems.jpg) | [14. Chest](evidence/14-storage.jpg), [drawer](evidence/14a-open-drawer.jpg), [cabinet](evidence/14b-open-cabinet.jpg) and [component artwork](evidence/14c-joinery.jpg) |
| [15. Immersive mode](evidence/15-immersive.jpg) | [16. Botanical print close-up](evidence/16-native-detail.jpg) |
| [17. Phone](evidence/phone-immersive.jpg), [tablet](evidence/tablet-immersive.jpg) and [WebKit phone](evidence/webkit-phone-immersive.jpg) | [Studio guides](evidence/inspector.jpg), [shadow pass](evidence/shadow-pass.jpg) and [optional moon detail](evidence/moon-detail.jpg) |

Room views are browser captures. The approved illustration is the supplied master. The landscape, joinery and botanical contact sheets show the actual exported textures. The full texture proof sheets include alternate poses, source parts and material masks. [Sheet 1](evidence/textures-1.jpg) · [Sheet 2](evidence/textures-2.jpg) · [Sheet 3](evidence/textures-3.jpg) · [Sheet 4](evidence/textures-4.jpg) · [Sheet 5](evidence/textures-5.jpg)

## Art and construction

Twenty lossless illustrated source sheets supply the new architecture, window landscape, bookcase, bindings, furniture, storage parts, fabric, plants and decorations. The two pets and swappable table arrangements reuse independent L1 sprites. A 1670 × 941 world supplies positions, bounds, ownership, physical support, paint order and joint endpoints. The renderer consumes this model as textured SVG. The registered shell includes a shared arched aperture. The outdoor painting is assembled separately from the frame, mullions, latch and glass. [Lossless masters](../../../art/living-world/l2) · [Scene model](../../../src/components/living-world/l2/model.ts) · [Texture exporter](../../../scripts/living-world-l2/paint.cjs)

- **Bookshelf.** The master is an uninterrupted empty well. Backing and stiles are independent. Each shelf has a top, underside shadow and front lip. All 31 shelf books, including the two horizontal stacks, are individual records. A record supplies its ID, title, binding, page count, height, location and order. Placement observes available space and reserves room for the gift and vase. The same record can change shelves or switch between flat and upright display.
- **Cabinets and containers.** Each lower cabinet has a empty painted interior, separate door, knob and two hinges. The chest has a rear shell, occluding front wall, lock, two hinges, lining, content bounds and two lid paintings. The gift has separate tissue, paper walls, content bounds, removable lid and ribbon. Drawers have painted wells, boxes, marbled floors, fronts, pulls and slide endpoints. The hand-drawn note demonstrates the content layer. The Studio can show the hinge axis or slide direction of a selected moving part.
- **Textiles and decorations.** The bare chair, seat cushion, shawl and its fringe render separately. The bench, throw, fringe, pillows, curtain, tie and tassel each have their own visibility. Shared patterns and repeated hardware reuse their texture. Botanical arrangements keep their vessels and stems independently swappable.
- **Light.** Sunlight, atmosphere, room shading, window projection, glass reflections, board shadows and local lamp, candle and lantern glow are separate passes. Objects own their contact shadows. Selected bodies also project a cast silhouette. The material inspection uses authored value-response masks where available. The painted wood and cloth retain directional highlights and local shading.

The catalog contains **169 independently registered painted instances**, 17 logical groups and 18 optical or guide entries, including two unpainted container volumes. The desktop browser removed and restored all **204** entries through the Studio controls. The removal check compares actual mounted draw entries and their order. The screenshots and texture sheets provide separate visual evidence. Opacity, occlusion and group ownership affect how many parts are visible in a given pose. The original manifest retains its six historical columns and now records the L2 evidence and readiness separately. [Catalog and native scales](evidence/catalog.json) · [Individual removal log](evidence/desktop.json)

## Browser measurements

Measurements came from a local Next.js development server in fresh browser contexts on one Windows host. Cold and reload times run from navigation until the room textures decoded and the fonts were ready. Frame intervals cover 72 animation callbacks during the actual bookshelf transition. Input latency measures a click to the second animation callback. Mobile and tablet results use touch emulation at DPR 1.

| Browser and viewport | Cold / reload | Median / p95 interval | Intervals over 33.34 ms | Click to second callback |
| --- | ---: | ---: | ---: | ---: |
| [Edge 158, 1440 × 810](evidence/desktop.json) | 716 / 455 ms | 6.1 / 18.3 ms | 2 | 104.4 ms |
| [Edge 158, 820 × 1180](evidence/tablet.json) | 553 / 438 ms | 6.1 / 6.3 ms | 0 | 59.2 ms |
| [Edge 158, 390 × 844](evidence/phone.json) | 551 / 405 ms | 6.1 / 6.3 ms | 0 | 68 ms |
| [WebKit 26.5, 390 × 844](evidence/webkit-phone.json) | 786 / 329 ms | 22 / 43 ms | 15 | 81 ms |

The default scene requested 122 distinct texture URLs, with 4,680,588 encoded body bytes and an estimated **79.66 MiB** for a decoded RGBA copy. The complete L2 catalog has 151 WebPs totaling 6,134,786 bytes, including optional poses and processing intermediates. L1 runtime textures are counted in the default scene measurement. Browser surfaces, mipmaps and driver allocations are additional.

A second test moved the same furnished composition in a 390 × 844 viewport. Edge p95 intervals were 6.2 ms for SVG, 6.4 ms for Canvas 2D and 6.1 ms for WebGL. In WebKit they were 52, 16 and 20 ms respectively. The alternatives reused a single composed texture, taking 383 ms in Edge and 1,206 ms in WebKit to prepare. They exclude the expense of invalidating and rebuilding that texture during edits. Keeping the live model and SVG preserves direct inspection and full authored detail. A transient cache during camera travel merits a physical-device trial if mobile animation becomes a release requirement. [Camera comparison and raw timings](evidence/camera-comparison.json)

At the desktop review size the projected bookcase backing reaches native resolution at 2.67×, the desktop at 2.26×, a sample spine at 4.11× and the botanical print at 4.71×. Individual L2 parts cap inspection at their native projected pixel density, with the overview as the minimum. Group inspection can reveal mixed resolutions in neighboring objects. See the catalog for both dimensions used in each calculation.

## Artistic assessment and remaining work

The reconstruction retains the desk, arched window, mountain valley, heart chair, sleeping cats and bookcase in their recognizable positions. The original has deeper coordinated sunset shadows, denser shelf dressing and a more unified sweep of light across furniture. The study makes the underlying woodwork and removable pieces easier to inspect. Matching the master’s quality remains an art-direction judgment.

- The shawl master supplies 228 × 324 pixels for the registered 174 × 379 region. Its solo view is capped at approximately overview density. A closer textile shot needs an aligned front-and-back drape painted at least 700 × 1,500 pixels, with embroidery, a clean matte and independently registered tassels. Two attempts to obtain a new detail painting from the image generator failed to connect.
- Continuous chest and cabinet rotation needs intermediate underside and side-wall paintings or a fully surfaced moving mesh. The present study provides both end poses, hardware, axes, lining and usable content bounds. The room has one authored perspective. A free-orbit camera or physically accurate evening-to-night relighting would require additional assets.
- The shelf uses fictional books. Opening real Memory Books, writing placement to an account, storing real keepsakes, eligibility rules and retrieval belong to later integration. All edits in this room last for the current visit.
- Physical iPhone performance and sustained GPU memory behavior remain unmeasured. The Windows WebKit result identifies an animation bottleneck worth retaining in future performance reviews.

## Reproduction

Use the locked dependencies in the R&D branch. Run `npm ci` and `npm run dev -- --hostname 127.0.0.1 --port 3174`. The room and the earlier L1 study are available in development. The branch is excluded from automatic Vercel Git deployments.

Use `node scripts/living-world-l2/paint.cjs` to rebuild the textures. With Playwright and its browser engines installed, set `ROOM_PLAYWRIGHT` to the Playwright module if it is outside the project. Optionally set `ROOM_BROWSER` to a local Chromium executable. Run `node scripts/living-world-l2/review.cjs`, then `camera-bench.cjs`, `plates.cjs` and `status.cjs` from the same scripts directory using paths relative to the repository root. The browser runner verifies the storage poses, independent cabinet state, vase and flower variants, book placement, actual pointer or touch picking, category visibility, keyboard return and reduced motion. All four runs recorded zero uncaught page errors and zero private-space API calls.

The repository suite passed all 109 tests. ESLint, TypeScript and the optimized Next.js build passed. A separate loopback server running that build returned 404 for both research routes and 200 for `/memory-books`. The development server returned 200 for both study routes.
