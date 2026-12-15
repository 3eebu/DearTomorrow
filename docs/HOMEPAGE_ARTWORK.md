# Dear Tomorrow · Stage 01 illustration handoff

The layout uses independent objects above a warm ivory ground. Keep the left reading area quiet. Use a muted walnut table, translucent late-afternoon light, ivory linen with faded red thread, and softly painted edges. The right side can carry more detail. Leave the logo, headlines, buttons, newspaper copy and crossword to the browser.

## How to read these measurements

Desktop and phone columns give actual CSS pixels from Chromium at **1440 × 900** and **390 × 844**. They describe the unrotated layout boxes before masks, perspective, shadows or clipping. Source dimensions are recommended master canvases in pixels. Keep editable originals and export transparent WebP layers in sRGB, or SVG for small marks. Use separately composed phone crops for the wide environment. Preserve proportions for the cup and other individual objects.

### Environment

| Suggested file and purpose | Source · ratio | Desktop | Phone | Alpha | Animation layers | Position and crop allowance | Temporary element |
|---|---|---|---|---|---|---|---|
| `walnut-desk.webp` · table and curved rim | 3200 × 3200 · 1∶1 | 1094 × 1053 | 616 × 414 | Yes | Separate top and apron for paper occlusion | Desktop origin (346, 72). Keep 12% soft bleed on the left, rim in the lower 20%. Phone origin (−203, 505), allow 33% left crop and 4% right crop | `desk.svg` |
| `walnut-desk-phone.webp` · shallow phone crop | 2700 × 1800 · 3∶2 | — | 616 × 414 | Yes | Same top and apron split | Match phone desk origin. Preserve curve through bottom right. Allow the same side crops | Mobile desk sizing and mask |
| `floor-rug.webp` · glimpse below rim | 3200 × 3200 · 1∶1 | 1094 × 1215 | 616 × 457 | Yes | Static floor and rug, separate cast shadow | Align to desk origin. Motif in rightmost 30%, 75–88% down. Allow 12% bottom fade and 35% left crop | `floor.svg` |
| `ivory-linen.webp` · stitched cloth and drape | 3200 × 3200 · 1∶1 | 1094 × 1053 | 616 × 414 | Yes | Drape separate from desk, stitch follows cloth | Desktop origin (346, 72), phone (−222, 505). Keep 10% bleed at top and bottom. Phone crops 36% left, so carry hem into upper middle | `linen.svg` and CSS gradient folds |
| `tea-set.webp` · hand-painted china | 960 × 960 · 1∶1 | 204 × 204 | 90 × 90 | Yes | Cup, saucer, drink surface, optional steam separately | Upper right at (1308, 90) or (328, 517). Allow 36% right crop. Preserve the left 60% with the floral motif | `cup.svg` |
| `window-branch.webp` · upper-left leaves | 1440 × 1080 · 4∶3 | 346 × 259 | 156 × 117 | Yes | Branch and two leaf groups | Upper left, phone offset (−23, 38). Allow 16% left crop. Keep wordmark and bottom right clear | `branch.svg` |
| `leaf-shadow.webp` · moving leaf shade | 1440 × 1080 · 4∶3 | 346 × 259 | 94 × 70 | Yes | Independent translucent shadow | Same anchor as branch before transform. Allow 22% lateral bleed and feather every edge | Branch pseudo-element with blur and skew |
| `window-light.webp` · diffuse window light | 3200 × 2400 · 4∶3 | 1440 × 1125 | 390 × 1129 | Yes | Static wash, keep contact shadows in CSS | Cover hero plus 25% below. Keep central 40% low contrast, allow side crop and fade bottom 35%. Use a portrait crop on phones | Hero gradient overlay |
| `linen-grain.webp` · continuous surface texture | 680 × 680 · 1∶1 | 170 × 170 tile | 170 × 170 tile | Yes | Static | Seamless on all sides, no vignette or painted border | `grain.svg` |
| `ink-stroke.svg` · irregular burgundy fill | 1200 × 240 · 5∶1 | 248 × 51 | 193 × 46 | Yes | Static | Behind primary action, keep outer 8% irregularity clear of lettering. Scale ends independently | Primary action background and radius |
| `quill.svg` · pen mark | 128 × 128 · 1∶1 | 24 × 24 | 19 × 19 | Yes | Static | Inside action, 8% clear margin. Sizes rounded from 1.35 em | Inline feather path |

### Blank sheets and editorial spots

Each sheet needs an unprinted base. Keep folds soft so the live ink reads clearly. Leave 4% inside each edge for trim. Artwork in the third table is a separate layer inside each paper. For the table below, all six masters require transparency and independent front, folded corner and reverse layers. Keep the contact shadow separate. The current stand-ins are the sheet background, clipping polygon and two offset pseudo-elements in `newspaper.module.css`.

| Blank sheet and purpose | Source · ratio | Desktop | Phone | Placement and additional safe area |
|---|---|---|---|---|
| `sunday-paper.webp` · Sunday Edition | 1500 × 1110 · 50∶37 | 331 × 245 | 164 × 121 | Upper left, −11°. Lower right 25% may be covered |
| `afternoon-paper.webp` · Afternoon Gazette | 1500 × 1110 · 50∶37 | 290 × 215 | 137 × 101 | Upper right, +9°. Allow 30% lower overlap |
| `little-paper.webp` · Little Things Journal | 1500 × 1290 · 50∶43 | 282 × 243 | 144 × 124 | Left of stack, −13°. Right 45% may be hidden |
| `weekend-paper.webp` · Weekend Review | 1500 × 1110 · 50∶37 | 258 × 191 | 133 × 98 | Right edge, −9°. Allow 20% left overlap and 15% right crop |
| `keepsake-paper.webp` · hero edition | 1800 × 1584 · 25∶22 | 403 × 355 | 207 × 182 | Front centre, −6°. Keep upper 70% clear. Lower right can slip behind Special |
| `special-paper.webp` · hanging sheet | 1500 × 1050 · 10∶7 | 314 × 220 | 148 × 104 | Lower right, +14°. Reserve bottom 24% for curl and shadow |

| Illustration and purpose | Source · ratio | Desktop | Phone | Alpha | Animation layers | Placement and safe crop | Temporary element |
|---|---|---|---|---|---|---|---|
| `sunday-cottage.webp` · lit windows | 960 × 660 · 16∶11 | 154 × 106 | 76 × 52 | Yes | Static spot | Sunday right column. Keep roof and windows within central 75% | `cottage.svg` |
| `afternoon-books.webp` · books on sill | 900 × 660 · 15∶11 | 135 × 100 | 63 × 47 | Yes | Static spot | Afternoon right column. Allow 15% lower overlap | `books.svg` |
| `little-cat.webp` · sleeping cat | 1100 × 400 · 11∶4 | 196 × 71 | 99 × 36 | Yes | Static spot | Under Little Things headline. Keep face in left 55%, 10% edge bleed | `cat.svg` |
| `weekend-drawer.webp` · rediscovered letters | 900 × 620 · 45∶31 | 120 × 83 | 61 × 42 | Yes | Static spot | Weekend right column. Keep focal letter left of the last 25% | `letter.svg` |
| `keepsake-tree.webp` · garden tree and swing | 1400 × 1000 · 7∶5 | 181 × 129 | 92 × 66 | Yes | Static spot | Keepsake right column. Centre trunk and swing, feather 15% edges | Masked `memory-tree/environment/master-960.webp` on home only |
| `special-blossoms.webp` · first spring flowers | 980 × 720 · 49∶36 | 154 × 112 | 72 × 53 | Yes | Static spot | Special right column. Leave bottom 20% expendable for curl | `spring.svg` |
| `sealed-envelope.webp` · small illustrated advert | 1100 × 480 · 55∶24 | 177 × 77 | 90 × 40 | Yes | Static spot | Lower left Keepsake panel. Keep wax seal centred with 12% bleed | `letter.svg` in supplement |
| `press-sprig.svg` · masthead ornament | 240 × 180 · 4∶3 | 48 × 36 | 25 × 19 | Yes | Static, mirrored pair | Both sides of masthead, 8% breathing room. Sizes shown for Keepsake | `sprig.svg` |

## Implementation notes

- The outer scene spans the opening and introduction with native scrolling. At 1440 px wide, the headline ends at x = 506 and the nearest paper begins at x = 634. At 1920 px the gap is 170 px. The other desktop sample, 1024 px, leaves 117 px.
- At widths up to 850 px the stack sits below the actions. The phone layout occupies 390 × 398 px for the papers. At 768 × 1024 the stack is 768 × 783 px and the focal paper measures 407 × 358 px. Check both before approving crops.
- At 1920 × 1080 the table layer is 1459 × 1264 px, cup 273 × 273 px and lead paper 538 × 473 px. Deliver smaller responsive exports as well as the layered source files.
- Swap article copy and spot paths in [editions.ts](../src/components/home-opening/editions.ts). Placement, paper geometry and folds live in [newspaper.module.css](../src/components/home-opening/newspaper.module.css). The [opening styles](../src/components/home-opening/home-opening.module.css) control the other layers. Recheck spot heights if headline lengths change.
- Stage 01 papers are decorative with a replay button. Reading, dragging, physical simulation and independent steam or leaf animation are future work.
