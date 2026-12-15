# Dear Tomorrow · Stage 02A artwork and ivory linen handoff

The homepage uses the [approved walnut master](artwork/walnut-writing-table-desktop.png) in the Stage 01B composition. Sharp produces both square WebPs directly from the 3200 × 3200 PNG at quality 86, alpha quality 100 and effort 5. The existing CSS controls sizing, edge masks and cast shadows. The next painted layer is the ivory linen.

## Ivory linen · Illustration Studio

| Layout | Clean transparent template | Separate stitch reference | Master size | Displayed size and origin |
|---|---|---|---|---|
| Desktop | [Silhouette](artwork/linen-desktop-silhouette.png) | [Hem](artwork/linen-desktop-hem-reference.png) | 3200 × 3200 · 1∶1 | 1094 × 1053 at (396, 72) |
| Phone | [Silhouette](artwork/linen-mobile-silhouette.png) | [Hem](artwork/linen-mobile-hem-reference.png) | 3000 × 2100 · 10∶7 | 601 × 414 at (−203, 472) |

Paint inside the clean silhouette. Preserve the whole canvas, including transparent space to the right and the bleed at the top and left. Both masks follow the outer contour of [linen.svg](../public/desk/linen.svg) before any CSS blending. Keep the fabric opaque inside that contour. Leave the edge fades and external shadow to the browser.

Use the corresponding hem image to position a fine, faded burgundy running stitch. Its path is shifted 1.5% of the canvas width left from the cloth path, or 48 px on desktop and 45 px on mobile. Keep the stitching separate in the working file. On phones only the short upper arc enters the viewport. Keep the weave subtle, with soft light from the upper left. Exclude the table, papers, cup, foliage and type from both linen exports.

## Composition and delivery

- Treat **1440 × 900** as the desktop reference and **390 × 844** as the phone reference. All layout figures below are rounded CSS pixels from Chromium. **W × H at (x, y)** locates the unrotated layer from the document's upper left. Negative x means offscreen left. Render dimensions include transparent margins. Source dimensions are recommended master sizes in pixels.
- Light comes from the **upper left**. Use a warm highlight along the upper-left lip and on the exposed wood. Darken the front rim. Cast shadows down and right, softening with distance. Use the same angle on both layouts. Keep printed spots flat on their sheets. Leave shadows between objects to CSS.
- Stack the floor and rug behind the table, followed by linen, china and papers. Keep the branch and its shadow independent of the reading area. Leave the wordmark, headlines, all controls, paper mastheads, articles, dates, weather, crosswords and ink lettering in HTML. Keep the replay target clear of artwork.
- Deliver layered masters in sRGB. Every raster layer below needs **transparent WebP** with clean alpha and no ivory matte. Export line marks as transparent SVG. Also supply 1× and 2× crops sized for the intended screen. The “Phone art” column identifies layers that need separate framing at widths **up to 850 px**. A second crop from a shared master is sufficient if it preserves the boundaries. All other objects use one proportional design.
- Keep the top, rim, drape and papers independently replaceable. Keep moving parts on separate source layers for later work. Stage 01B includes the entrance, pointer drift and replay. Reading, dragging, physical simulation, steam and leaf animation remain planned.

## Environment

| Proposed file and current stand-in | Master · ratio | Desktop | Phone | Phone art | Visible boundary, cropping and overlap |
|---|---|---|---|---|---|
| [Desktop WebP](../public/desk/walnut-desk.webp) and [mobile WebP](../public/desk/walnut-desk-phone.webp) | 3200 × 3200 · 1∶1 | 1094 × 1053 at (396, 72) | 601 × 414 at (−187, 472) | Shared | Desktop uses 1920 × 1920 above 850 px. Mobile uses 960 × 960 through 850 px. |
| `ivory-linen.webp` and `ivory-linen-phone.webp` · `linen.svg` | 3200 × 3200 · 1∶1 / 3000 × 2100 · 10∶7 | 1094 × 1053 at (396, 72) | 601 × 414 at (−203, 472) | Separate | Cover the left table edge, under Sunday. Hem runs from about 53% across at top to 24% near centre and 10% near the drape. Low-contrast thread about 1.5% inside. Allow 9% left bleed, 7% top and 15% bottom blending. Phone crops 34% left and 1.3% right. Keep its short diagonal hem in the upper-left opening. |
| `floor-rug.webp` and `floor-rug-phone.webp` · `floor.svg` | 3200 × 3520 · 10∶11 / 2800 × 2100 · 4∶3 | 1094 × 1215 at (396, 72) | 601 × 457 at (−187, 472) | Separate | Below rim only. Keep motif in the lower right. Desktop soft ellipse centred at (93%, 78%) with radii (55%, 15%). Phone centre (85%, 79%), radii (60%, 20%). Leave the last 7% desktop and 1% phone transparent. Same horizontal crop as desk. |
| `tea-set.webp` · `cup.svg` | 960 × 960 · 1∶1 | 204 × 204 at (1318, 90) | 86 × 86 at (328, 488) | Shared | Preserve the left 59% of the saucer and handle. Right crop about 40% desktop and 27% phone. Keep cup, drink and saucer separate, behind the Gazette. |
| `window-branch.webp` · `branch.svg` | 1440 × 1080 · 4∶3 | 346 × 259 at (0, 0) | 140 × 105 at (−23, 35) | Shared | Allow 17% left crop. Keep the lower right open around the headline and clear the wordmark. Separate stem and leaf groups. |
| `leaf-shadow.webp` · branch pseudo-element | 1440 × 1080 · 4∶3 | 346 × 259 at branch origin | 94 × 70 at branch origin | Shared | Before CSS transform. Offset 22% right and 28% down, skew 22°, scale 126% × 83%. Feather all sides, keep outer 20% free of hard detail. Shadow stays beneath text. |
| `window-light.webp` and `window-light-phone.webp` · hero gradient | 3200 × 2500 · 32∶25 / 1560 × 4352 · 195∶544 | 1440 × 1125 at (0, 0) | 390 × 1088 at (0, 0) | Separate | Diffuse wash behind the desk, covering 125% of hero height. No hard window bars. Keep middle 40% low contrast. Fade final 37% to transparent. |
| `linen-grain.webp` · `grain.svg` | 2084 × 1588 · 521∶397 | 521 × 397 tile | 521 × 397 tile | Shared | Seamless bleed on all sides. Retain the halved grain strength. Avoid distinct repeating knots or dots. Overlay fades through the introduction. |
| `ink-stroke.svg` · primary action fill | 1200 × 240 · 5∶1 | 248 × 51 below lead | 193 × 46 below lead | Shared | Stay inside button bounds. Keep outer 8% irregularity away from lettering. Scale ends independently. |
| `quill.svg` · inline feather | 128 × 128 · 1∶1 | 24 × 24 | 19 × 19 | Shared | In the primary action before its label. Leave 8% clear on each edge. |

### Wooden desk boundary

- The [desk template](desk-shape.svg) uses a 1000 × 1000 coordinate system and a rim offset of **34 units**. The back arc reaches about 3% from the top. At lower centre the tabletop ends around 92% down, with the rim ending around 96%. The curve rises toward the right edge. No horizontal bottom fade. Keep the separate warm cast shadow outside the artwork.
- On desktop, the layer starts at 27.5% of viewport width and 8% of hero height. Its size is 76% of viewport width by 117% of hero height. The last 4.6% of its width falls beyond the screen. Linen hides the leftmost area. The wood mask reaches full opacity at 12% across. Keep the near edge unobstructed from 15% across to the right bleed.
- On phones the desk begins below the storage disclosure. The visible horizontal interval of the master is approximately **31.2–96.1%**. The mobile rim is about 14 px deep at centre, versus 36 px on desktop. The shared painting is displayed at a wider aspect ratio on phones, so the grain appears flatter there.
- At 1440 px, the intro heading starts at y = 1038 while the rim is still visible. At 390 px the table ends around y = 868, the floor recedes into ivory, and the heading begins at y = 962. The fixed navigation occupies the last 73 px of the 844 px example. The full desk appears through normal scrolling.

## Six independent newspapers

Use **one transparent WebP design per sheet across desktop and phone**. The visible edges come from the unprinted front, separate reverse sheets and folded corner. Keep 4% inside each edge clear for trim. Use subtle warm shadows at contact, lighter on the upper left. Reserve all typography for the browser. The current bases, folds and shadows are in [newspaper.module.css](../src/components/home-opening/newspaper.module.css).

| Blank sheet | Master · ratio | Desktop | Phone | Rotation, visibility and overlap |
|---|---|---|---|---|
| `sunday-paper.webp` · Sunday Edition | 1500 × 1110 · 50∶37 | 305 × 226 at (753, 180) | 168 × 124 at (35, 524) | −12°. Upper left. Gazette may cover the right edge, Keepsake the lower right 35%. |
| `afternoon-paper.webp` · Afternoon Gazette | 1500 × 1110 · 50∶37 | 275 × 203 at (1020, 216) | 133 × 98 at (187, 544) | +8°. Across Sunday, below the cup. Allow lower 40% to sit under Keepsake. |
| `little-paper.webp` · Little Things Journal | 1500 × 1290 · 50∶43 | 267 × 230 at (708, 423) | 140 × 121 at (20, 639) | −16°. Left of stack. Right 55% may be covered. Phone has about 6 px of left clearance. |
| `weekend-paper.webp` · Weekend Review | 1500 × 1110 · 50∶37 | 244 × 181 at (1204, 387) | 125 × 92 at (261, 623) | −5°. Right edge. Keep focal detail in the right half with 8% outside bleed. Allow 45% left overlap. |
| `keepsake-paper.webp` · Keepsake Edition | 1800 × 1584 · 25∶22 | 397 × 349 at (868, 369) | 211 × 185 at (94, 595) | −7°. Frontmost. Keep all four corners and the entire editorial area clear. Rotated x bounds are 848–1284 and 83–315. |
| `special-paper.webp` · Special Edition | 1500 × 1050 · 10∶7 | 298 × 208 at (1104, 747) | 152 × 106 at (211, 774) | +16° desktop, +12° phone. Upper-left corner slips below Keepsake. The lower right hangs over the rim. Reserve the bottom 24% and rightmost 32% for a separate curl. |

### Printed illustrations

Use **shared transparent artwork** for both layouts. Each spot is static on the page, with soft ink edges and no external cast shadow. Position it relative to the sheet, so it follows the paper's rotation. Browser measurements below include the space available for the artwork. Keep the image proportional inside it.

| File and current stand-in | Master · ratio | Desktop | Phone | Visible placement and crop allowance |
|---|---|---|---|---|
| `sunday-cottage.webp` · `cottage.svg` | 960 × 660 · 16∶11 | 142 × 98 | 78 × 54 | Sunday right column. Keep roof and lit windows in central 70%. |
| `afternoon-books.webp` · `books.svg` | 900 × 660 · 15∶11 | 128 × 95 | 61 × 46 | Gazette right column. Keep cup and books above lower 35% overlap. |
| `little-cat.webp` · `cat.svg` | 1000 × 400 · 5∶2 | 168 × 67 | 88 × 35 | Below Little Things headline. Keep the face within left 60% and allow 10% edge bleed. |
| `weekend-drawer.webp` · `letter.svg` | 900 × 620 · 45∶31 | 114 × 78 | 58 × 40 | Weekend right column. Keep focal letter within middle 60% to clear right crop. |
| `keepsake-tree.webp` · homepage use of Memory Tree landscape | 1400 × 1000 · 7∶5 | 178 × 127 | 94 × 67 | Keepsake right column. Centre trunk and swing. Feather outer 15%. Leave the Memory Tree page unchanged. |
| `special-blossoms.webp` · `spring.svg` | 980 × 720 · 49∶36 | 146 × 106 | 74 × 54 | Special right column. Keep flowers out of lower 24% curl. |
| `sealed-envelope.webp` · supplement `letter.svg` | 1100 × 480 · 55∶24 | 174 × 76 | 92 × 40 | Lower left Keepsake panel, additional −6°. Centre the seal with 12% bleed. |
| `press-sprig.svg` · `sprig.svg` | 240 × 180 · 4∶3 | 48 × 36 | 25 × 19 | Mirrored pair flanking each masthead. Keep 8% breathing room. Sizes shown for Keepsake. |

## Placement checks

- At 1440 px the headline ends at x = 506 and the first paper starts at x = 681. At 1920 px the gap is 233 px. At 1024 px it is 150 px. Keep all three reading areas clear.
- At 1920 × 1080 the desk occupies 1459 × 1264 at (528, 86), cup 273 × 273 at (1757, 108), and Keepsake 529 × 466 at (1156, 443). At 768 × 1024 the desk occupies 1183 × 815 at (−369, 681), and Keepsake 415 × 365 at (184, 924).
- Reserve the **46 × 46** replay hit area at (768, 792) on desktop and (59, 790) on phones. The icon is a live button. Under reduced motion the papers are still and the replay control is hidden.
- Edit text and spot paths in [editions.ts](../src/components/home-opening/editions.ts). Recheck artwork heights after headline changes. The [opening styles](../src/components/home-opening/home-opening.module.css) position the environment and control the mobile crop.
