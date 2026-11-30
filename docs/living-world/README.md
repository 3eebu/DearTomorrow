# The Living World · L1 review

The next milestone is available in the [L2 reconstruction and visual review](l2/README.md).

The sunset reading nook is a development-only study on `codex/library-studio-rd`, based on integrated refinement commit `a5483cc08117015ab69a24b08b3ad2dec2b4e8aa`. Open [the local room](http://127.0.0.1:3174/lab/living-world) while the development server is running. To start it from this branch, install the locked dependencies with `npm ci` and run `npm run dev -- --hostname 127.0.0.1 --port 3174`. The study needs no account or environment secrets.

![The interactive reading nook on desktop](evidence/desktop-room.jpg)

**Start with Room Studio → Remove chair.** The complete desk apron, bench planks, rug and floor appear behind it. Restore the chair and choose either arrangement for either vase. Open the keepsake drawer to see its painted brass front travel outward, exposing the walls, patterned lining and a fictional note. Tap either sleeping cat for a separate close-up. Previous view and Full room return the camera. Room changes are temporary.

[11-second walkthrough](evidence/room-walkthrough.webm) · [Chair removed](evidence/desktop-chair-removed.jpg) · [Open drawer](evidence/desktop-open-drawer.jpg) · [Lavender in celadon](evidence/desktop-flowers.jpg) · [Tablet](evidence/tablet-room.jpg) · [WebKit phone](evidence/webkit-phone-room.jpg) · [Phone cat close-up](evidence/webkit-phone-cat.jpg)

## Research deliverables

- [Visual analysis, asset profiles and art requests](ART.md) and [112-entry production manifest](asset-manifest.tsv). Parent IDs, source-coordinate rectangles and inherited profiles describe hidden surfaces, lighting, shadows, artwork, intended states, formats, detail and variants.
- [Renderer comparison, scene hierarchy, coordinate calibration and architecture](ARCHITECTURE.md). Includes camera and interaction, local light receivers, pet animation, proposed room/container documents and integration boundaries for private books, letters, Journey checkpoints, photos and Memory Tree memories.
- [L1–L11 implementation roadmap and review gates](ROADMAP.md).
- [Lossless sources and reference](../../art/living-world/l1/), [optimized textures](../../public/living-world/l1/), [typed scene and study renderer](../../src/components/living-world/). The renderer-comparison script, art exporter, interaction runner and film capture are in [scripts](../../scripts/).

## What the prototype establishes

Independently painted subjects can retain the reference's warm wood, fur and floral detail. The clean plate makes removing the chair believable at full-room scale. The cutouts and reconstructed furniture are interpretations of the illustration. The first flower atlas showed pale edges when composited against wood; the runtime set uses a second chroma-matted master. The generated chair uses one painted asset for its frame, cushion and shawl. The tabletop bouquet and both pets are individually drawn over complete supports. The books, most other furniture, outdoors and architectural lighting still share a sunset plate. Accurate relighting, high-magnification wood grain, independent chair textiles, moving pets, real memory delivery and persistent room editing require their later milestones. The drawer's projected geometry and folded study note are prototype artwork.

Three small renderer samples used the same painted chair and desk. Their measured p95 presentation intervals were 6.2 ms for DOM images, 6.1 ms for textured SVG and 6.2 ms for Canvas 2D on the desktop test host. The visible brushwork survived all three. Textured SVG was selected for L1 because shared transforms, masks, direct hit regions and keyboard focus work with the small object count. Revisit the GPU choice after producing a denser scene. [Visual comparison](evidence/renderer-comparison.jpg) · [Raw comparison](evidence/renderer-comparison.json)

## Verification · November 29, 2026

The interaction runner tested chair removal/restoration, both flower and vessel swaps, drawer opening and closing, focus on both cats by pointer or touch, camera return, keyboard controls, reduced motion, isolated refresh and horizontal fit. Each run produced zero uncaught page errors and zero private-space API requests. An initial Windows WebKit launch failed before navigation. Subsequent WebKit runs completed the interactive checks. [Browser data](evidence/browser.json)

| Local browser and viewport | Warm frame sample | Median / p95 | Intervals longer than 33.34 ms |
| --- | ---: | ---: | ---: |
| Edge 158 · 1440 × 960 | 101 | 6.1 / 6.1 ms | 0 |
| Edge 158 · 820 × 1180 · touch emulation | 101 | 6.1 / 6.2 ms | 1 |
| Edge 158 · 390 × 844 · touch emulation | 101 | 6.1 / 6.2 ms | 1 |
| Playwright WebKit 26.5 · 390 × 844 · touch emulation | 101 | 16 / 16 ms | 0 |

These samples measure animation-frame callback spacing during camera/drawer interaction on one Windows machine. They do not measure presented GPU frames, thermal behavior or physical iPhone performance. The eleven runtime textures across all variants total 1,083,466 bytes on disk. A four-byte RGBA copy of every texture would total 12,570,052 bytes (about 12.0 MiB). Driver GPU allocation was not measured. The full room has no application-driven continuous animation loop.

`npm run lint`, `npm run typecheck`, `npm run build` and `node --test tests/*.test.cjs` passed (105 tests). A local optimized Next.js server returned HTTP 404 for `/lab/living-world` and HTTP 200 for `/memory-books`. The development route returned 200. The inventory test checks every registration, parent chain and the separate cat mounts. For reproduction set `ROOM_PLAYWRIGHT` to an installed Playwright module and optionally `ROOM_BROWSER` to a Chromium/Edge executable. With Playwright's WebKit installed and the loopback preview running, run `node scripts/living-world-browser.cjs`. The separate renderer comparison and film capture scripts use the same browser settings.

Review decision: approve the overview, chair-absent surfaces and flower edges before commissioning the L2 asset set. Production release, cloud synchronization and the later milestones remain separate decisions.
