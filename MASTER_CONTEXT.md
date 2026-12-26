# Dear Tomorrow

Dear Tomorrow is a place to write letters, make books and keep memories for someone you love. Opening it should feel like coming home. Someone should be able to make a beautiful first page without learning a design tool.

## Pick up here

| | Handoff |
| --- | --- |
| Active work | **Adventure Book** at `/memory-books` on [`3eebu/DearTomorrow` · `staging`](https://github.com/3eebu/DearTomorrow/tree/staging) |
| Last completed product stage | **21J.2** · [Tactile stationery and washi tape](https://github.com/3eebu/DearTomorrow/commit/82966754cb27e35ac05137784b7fa29fd5abec70) |
| Next proposed task | **21K.1A · Music and voice concepts**. Show the artwork for review before implementing players. |
| Sources | [Repository rules](AGENTS.md) · [Built features and verification](docs/PROGRESS.md) · [Local setup](README.md) |

This file carries decisions between laptops and cloud tasks. It cannot carry a private conversation, browser library, local preview or uncommitted work. Check the current Git history for newer work. The milestone above is a reference point, never a reason to roll back a checkout. The founder's latest request determines the task.

**Starter prompt for a fresh session**

> Read AGENTS.md and MASTER_CONTEXT.md in 3eebu/DearTomorrow on staging. Check the latest changes and open the four 21J.2 reference images. Continue Stage 21K.1A only. Show me the seven music player concepts and how music and voice fit the existing Adventure Book on desktop and mobile. Recommend the strongest direction and explain why. Stop for visual review. Leave the site and Git history unchanged.

## What the book looks like today

These are captures of the working editor with fictional guest content. Use them for proportions, lighting, controls and the space available on a real page. The current Media controls are the starting point for redesign. Earlier Studio images in `docs/review` predate this desk.

| Current view | Desktop · 1440 × 900 | Mobile · 390 × 844 |
| --- | --- | --- |
| A finished page with the stationery drawer open | [Open spread](docs/review/21j2-studio-desktop.jpg) | [Single page](docs/review/21j2-studio-mobile.jpg) |
| Media drawer with basic playable cards | [Selected film](docs/review/21j2-media-desktop.jpg) | [Song and film](docs/review/21j2-media-mobile.jpg) |

To reproduce the starting point, open **Adventure Book → Create a book → Open my book → Creative Studio → Media**. Use a separate guest profile and fictional content for review. The illustrated study and **Simple library** are two ways into the same collection.

## Stage 21K.1A · Concept brief

Music and voice belong together under **Media**. A reader should see something the author left on the paper, understand how to play it and stay in the book. The author should be able to change the player without reimporting their recording.

1. **Compare seven original player designs** on one sheet at comparable scale. Show the resting appearance and indicate what moves during playback. Keep the comparison sheet outside the actual UI.
2. **Show the strongest design in context** on the desktop spread and the phone page above. Show how an author adds sound and how a reader plays it. Include a voice memory and demonstrate a visible pause control. Use the existing drawer, dock and book dimensions.
3. **Give a recommendation** based on recognisability, touch use and how much room the memory has left. Show concept artwork for approval. No application edits, data changes or deployments in this step.

| Player | Detail to explore |
| --- | --- |
| Vinyl | Custom paper label, turning record and a needle that settles into the groove |
| Cassette | Handwritten title strip, spools turning and a physical play key |
| Radio | Warm dial light and a moving tuning needle |
| Modern music card | Personal cover art, clear progress and original controls |
| Music box | Hinged lid and a small turning figure |
| Gramophone | Brass horn, rotating platter and tonearm |
| Minimal waveform | Quiet ink marks, elapsed time and a clear play button |

**First direction to try.** Pair a vinyl single with a folded voice letter. A small handwritten line like “We missed the turn. You turned up the radio.” gives the record a reason to be there. Try a recorder, labelled cassette, waveform or photo with a voice note as alternatives. Keep the seven choices in the style picker. One chosen object belongs on the page.

The proposed audio actions are **Add music**, **Record your voice**, **Upload audio** and **Extract audio from video**. Keep the first choice easy to understand. Reveal colour, artwork, handwritten labels and dedications after selection. Playback should begin with a reader action. Tie animation to actual playback and keep play, pause, seek and transcript controls usable without motion.

## Design decisions to carry forward

- **Materials and light.** Warm ivory paper, walnut, deep mulberry ink, restrained gold, literary serifs and handwritten accents. Use crisp, hand-painted watercolour or gouache with visible strokes, believable contact shadows and one light direction. Avoid white haze, glossy effects, blurry glows and unrelated decoration.
- **Physical continuity.** The exact book chosen from the shelf lands on the desk, opens at its spine and retains its size, shape, pages, cover, foil and ribbon. Keep the mountain windows in view. Drawers, curtains, lamps, books and cats occupy the same room. Moving one object should leave its neighbours intact.
- **Simple controls.** Keep the main action easy to find. Put deeper customisation beside the selected object. Desktop uses facing pages and a side drawer. At 900 CSS pixels and below, give one page space above the tools. Keep Write, Photos, Media, Decorate, Draw and Pages within reach.
- **Motion.** Respond immediately to input. Watch for dropped frames on the first desk approach, book opening, page turns, dragging and scrolling into the tree. Reuse cached artwork, limit work on hidden elements and profile on the target hardware before claiming frame rates. Provide keyboard and touch alternatives, visible focus and reduced motion.
- **Personal details.** Kulfu is the slightly larger white Persian with icy blue eyes. Chippu is fluffier, grey with small cream muzzle and under-paw patches and green-gold eyes. Keep these details consistent with the [study artwork](public/study). Let discoveries stay subtle.

## Product map

| Area | Preserve |
| --- | --- |
| [Home and Our Story](src/components/home-opening) · `/` | One continuous scene. Ivory linen, walnut desk, monochrome Dear Tomorrow newspapers and the tiny tea-saucer inscription. The [header](src/components/site-navigation.tsx) fills gradually on scroll. Keep Keepsakes, Studio and the profile easy to find. [Desk assets](public/desk) |
| [Letters](src/components/letters) · `/letters` | Private writing, keepsakes and opening times. Distinguish an in-app unlock from email delivery. [Letters guide](docs/LETTERS.md) |
| [Adventure Book](src/components/memory-books) · `/memory-books` | Keep the existing route and internal memory-books names. Preserve the study, accessible library, editing, preview, reader and gift flows. |
| [Memory Tree](src/components/memory-tree) · `/memory-tree` | Asymmetric illustrated banyan, natural interactive leaves, memory scroll, timeline and accessible calendar. Test dense trees up to 2,400 memories. The historical `cherry` key preserves backup compatibility. [Tree artwork](public/memory-tree) |
| [Journeys](src/components/journey-letters) · `/journey-letters` | Six letters along a route. [Journeys guide](docs/JOURNEY_LETTERS.md) |

## Where to work

The app uses Next.js App Router, React, TypeScript and CSS Modules. Follow [the book route](src/app/memory-books/page.tsx) into [BookLibrary](src/components/memory-books/book-library.tsx). Use the existing document and save path across the room, library and reader.

| Implementation milestone | Starting files |
| --- | --- |
| Study, bindings and opening | [Room and cats](src/components/memory-books/study) · [Cover](src/components/memory-books/cover-renderer.tsx) · [Desk](src/components/memory-books/writing-desk.tsx) · [Page turns](src/components/memory-books/turning-page.tsx) |
| 21H · Studio in the study | [BookStudio](src/components/memory-books/book-studio.tsx) · [Tools](src/components/memory-books/studio-tools.tsx) · [Workbench styles](src/components/memory-books/studio.module.css) |
| 21I · Handwriting, photo finishes and placement | [Selection tools](src/components/memory-books/selection-tools.tsx) · [Geometry](src/lib/studio-geometry.ts) · [History](src/lib/studio-history.ts) |
| 21J and 21J.2 · Eight stationery collections, postmarks, peel and tear gestures | [Catalogue](src/lib/stationery.ts) · [Artwork](public/study/stationery) · [Gestures](src/components/memory-books/stationery-motion.tsx) |
| Existing media | [Clip card](src/components/memory-books/clip-card.tsx) · [Voice inspector](src/components/memory-books/voice-inspector.tsx) · [Voice player](src/components/memory-books/voice-memory.tsx) · [Shared objects](src/components/memory-books/creative-objects.tsx) · [Reader](src/components/memory-books/book-reader.tsx) |

**Media already works at a basic level.** Songs and films use `clipId` and `book.clips` with [file validation](src/lib/book-clips.ts) and a 6 MB input limit per clip. Voice memories use `voice.assetId` and `book.voiceAssets`, with [capture and conversion](src/lib/voice-capture.ts), [one-minute recordings](src/lib/book-voice.ts), four existing styles and optional transcripts. Keep both paths compatible with saved books. The [document validator](src/lib/memory-books.ts) enforces a 30 MiB project budget including encoded media.

For implementation work, check [document operations](src/lib/studio-document.ts), [book storage](src/lib/memory-book-storage.ts) and [account media tests](tests/accounts-media.test.cjs). Verify undo, redo, copy, save, reload, preview, playback, return to editing and backup recovery. A cancelled import or failed recording must leave the last good book intact.

Guest data lives in browser IndexedDB for that origin. A different laptop, browser profile or local port can show a different guest library. Export a backup before moving guest work. Configured Supabase accounts have a separate [My Space flow](docs/ACCOUNTS.md). Git carries source and approved demo assets only. Keep secrets, personal media, private stories and real account data out of the repository.

## Proposed work after visual approval

| Stage | Intended work |
| --- | --- |
| 21K.1B–D | Extend importing and recording with audio extraction. Build approved players and customisation. Explore a page or book soundtrack, trim, volume, loops and fades. |
| 21K.2A–C | Cinematic video concepts, then thumbnails, captions, trim and expansion back into the same page. Coordinate playback so music softens during voice or film. Check mobile battery use. |
| 21L–O | Refine layouts and templates, paper physics, gift wrapping and the recipient experience, then mobile performance and polish. Several of these systems already have working foundations. |

These are plans. Release readiness also depends on the [open verification list](docs/PROGRESS.md#unverified-release-work) and [staging runbook](docs/VERCEL_STAGING.md). Keep production deployment, payments and new paid services out of scope without explicit authorisation.

## Working across devices

1. Open the existing repository from the latest `staging` base. Check the branch, remote, status and recent commits per [AGENTS.md](AGENTS.md). Coordinate one owner per area when sessions overlap. Use separate task branches for parallel edits and review against `staging`. A task branch becomes available on `staging` only after integration.
2. Use Node 22 and `npm ci` in a fresh checkout. For a local guest session run `npm run dev -- --hostname 127.0.0.1 --port 3172` and visit `/memory-books` on that server. A loopback address belongs to the machine running it.
3. After edits, run `npm run typecheck`, `npm run lint` and `npm run build`. For Adventure Book changes run `node --test tests/studio.test.cjs tests/memory-books.test.cjs tests/book-physics.test.cjs tests/accounts-media.test.cjs`.
4. For browser checks, set `STUDY_URL` to the local origin. Run [media](tests/study-media.browser.cjs), [workbench](tests/study-workbench.browser.cjs), [stationery](tests/stationery-motion.browser.cjs) and [binding](tests/binding.browser.cjs) scripts with Node as relevant. They use Playwright and Chromium. The media test also needs FFmpeg. Use `STUDY_PLAYWRIGHT` and `STUDY_CHROME` for non-default tool locations.
5. At a milestone, refresh **Pick up here** and the starter prompt with the last completed work, any unresolved issues and the next agreed step. Record implementation evidence in [progress](docs/PROGRESS.md). Share the branch, commit or review link, checks and any verified preview. Distinguish a GitHub push from a tested deployment.
