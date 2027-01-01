# Dear Tomorrow

Dear Tomorrow is a place to write letters, make books and keep memories for someone you love. Opening it should feel like coming home. Someone should be able to make a beautiful first page without learning a design tool.

## Pick up here

| | Handoff |
| --- | --- |
| Active work | **Keepsakes → Adventure Book** at `/memory-books` on [`codex/22b-journeys-globe`](https://github.com/3eebu/DearTomorrow/tree/codex/22b-journeys-globe) |
| Current milestone | **21U · Adventure Book quality and performance**. Desk previews follow the edited page across screen sizes. The final page offers wrapping. Guest libraries use a worker for local saves. [Autosave rehearsal](tests/book-autosave.browser.cjs) · [Template flow](tests/adventure-templates.browser.cjs) |
| Opening gifts | **21T**. Untie the bow to reveal the cover. Gift Studio can add an optional closing note. After the final page, read again, replay the wrapping or return to that page. [File rehearsal](tests/wrapped-book.browser.cjs) · [Link rehearsal](tests/book-gifts.browser.cjs) |
| Book templates | **21S**. Create a book → Browse templates. Five illustrated editions with seven editable pages each. [Template model](src/lib/adventure-templates.ts) · [Browser rehearsal](tests/adventure-templates.browser.cjs) |
| Gift handoff | **21R**. Returning from wrapping keeps the edit session. Preview keeps the link settings and warns when a newly published link has older wrapping. [Wrapped file](tests/wrapped-book.browser.cjs) · [Link flow](tests/book-gifts.browser.cjs) |
| Studio and reader | **21Q**. Preview opens at the edited page. Back to Studio restores the editing page, tool, selection, zoom and undo history for this session. [Chrome regression check](tests/study-preview.browser.cjs) |
| Journey Letters milestone | [22J · Restoring shared Journey Letters](https://github.com/3eebu/DearTomorrow/commit/00ef44980d55ac7984d01290b25962642f6a2dea) |
| Latest verification | [Hosted gift rehearsal](tests/book-gifts.hosted.cjs) on deartomorrow.site at `d8498b3`. A verified fictional sender shared a wrapped book with three signed-out sessions. All three lost access on reload after revocation. Chrome desktop and phone emulation played the song and trimmed film. Windows WebKit failed the standalone media probe, so its playback check was skipped. |
| Next proposed task | [Physical iPhone Safari playback and handoff](docs/VERCEL_STAGING.md#adventure-book-gift-rehearsal). The local wrapped-book test can save a synthetic `Our June.dtgift` in `STUDY_SHOTS` for an independent reader check. |
| Sources | [Repository rules](AGENTS.md) · [Built features and verification](docs/PROGRESS.md) · [Local setup](README.md) |

This file carries decisions between laptops and cloud tasks. It cannot carry a private conversation, browser library, local preview or uncommitted work. Check the current Git history for newer work. The milestone above is a reference point, never a reason to roll back a checkout. The founder's latest request determines the task.

**Starter prompt for a fresh session**

> Read AGENTS.md, MASTER_CONTEXT.md and docs/PROGRESS.md. Check the latest GitHub history on codex/22b-journeys-globe. Keep Hadu's Arcade in Keepsakes and preserve existing spaces. Leave main and production untouched.

## Hadu's Arcade

Name Place Animal Thing uses a notebook cover and an original game interface. The host chooses categories, round count, duration, stopping rule and reviewer. Friends join by code. The host collects answers, suggests scores and sends standings through Supabase Realtime. Keep the host tab open. Room codes are for casual groups. Anyone with the code could observe the room, so use nicknames and avoid sensitive answers. There is no permanent match history or ranked submission.

Keep each game equally prominent in the library. Use flat illustrated covers, a brief interaction on hover or focus and the existing reduced-motion behavior. Choosing Together opens Watermelon in Take turns mode on one device. Best scores stay in this browser.

In Wordle Together each player gets six attempts at the same five-letter word. A handoff screen hides the first board on one device. On separate devices the host generates a code, waits for the guest to join and starts the game. Both boards stay visible. Supabase Realtime Presence tracks the two seats. Broadcast sends the round seed and submitted colour patterns. Drafts and guessed words stay on the player's device. Parties are temporary, so keep both tabs open. Anyone with the invite code can observe the channel. The client determines the answer and scores, so keep these matches unranked.

The eleven fruit portraits and lime playfield follow the screenshots Saad supplied. The game scales a 645 × 1041 field proportionally. Its wheel shows the merge order, while the two-column fruit key follows the reference layout. Each round starts empty with two cherries queued. Aim with a pointer or the arrow keys and drop with a click, touch release, Space or Enter. Both players share the field and score in Take turns. Swap works when the two queued fruits differ and recharges after five merges. A pair of watermelons clears for 1,000 points. [The simulation](src/lib/watermelon.ts) runs at fixed steps independently of the display refresh rate.

The section is called **Hadu's Arcade**. Use the original project as a gameplay reference and keep its artwork, layout and account system separate. The founder wants to introduce games gradually, with options for solo players and couples. Register each released game in [the catalogue](src/lib/games.ts) to include it in the library and game picker. The fictional example stays separate.

The preview adds each player's personal best from each game and gives ties equal rank. Regional filters players by their chosen region. Couples combines two consenting partners’ scores. These are provisional rules. Decide on comparable point scales before publishing scores. Live rankings will need verified results, public aliases, region selection and partner consent. No Games schema or hosted writes have been added.

## 22J · Private attachments

The local app passed a timed photo and voice attachment walkthrough using development Supabase Auth, PostgreSQL and private Storage. Chrome emulated the phone. The recipient tab was hidden and disconnected across the release time. The reader now offers a retry and reveals any transcript on audio failure. Returning through the browser’s back/forward cache now refreshes the schedule and attachments in place. A separate local Supabase walkthrough checks a private draft photo and a rescheduled envelope. Physical iPhone wake and playback still need verification.

## 22I · Sharing a journey

Open a cloud journey and choose **Review sharing**. The sender sees the connected person's name and decides whether to share. **Return to this journey** reopens that itinerary. A recipient opens it in Our Space. The local walkthrough uses real application routes and PostgreSQL with simulated Auth and REST interfaces. See the guide for test coverage and limitations.

## 22H · Recipient reader

The reader carries the boarding pass into each envelope. Readers can compare opening times, move between prepared envelopes and return to the last marker or list row. Shared waiting envelopes use generic stationery until the server provides the letter. The local PostgreSQL test uses two fictional accounts. Hosted account testing is still outstanding.

## 22G · Saved journey overview

The saved boarding pass pairs a painted route with six envelopes. Each numbered marker uses the same action as its row. The plane follows elapsed scheduled time after replay. On compact routes, markers can move aside with a line to their true position. Guest time comes from the device. The shared reader only opens letters present in the server response.

## 22F · Boarding pass and six-letter review

[Desktop pass](docs/review/22f-pass-desktop.webp) · [Desktop review](docs/review/22f-review-desktop.webp) · [Phone pass](docs/review/22f-pass-phone.webp) · [Phone review](docs/review/22f-review-phone.webp)

The previous Journey Letters handoff ended at 22E.2. The 22F name follows the next step in the working flow, from **Send a letter** to a saved itinerary. The artwork and numbering await creative review.

- Start on the globe, choose London and select **Send a letter**. The illustrated boarding pass keeps the chosen arrival and time zone. Both city names, elapsed time and approximate direct distance update on the stub.
- The new [alpine postcard](public/journeys/airmail.webp) is separate from the existing painted plane. Keep its path and the six opening controls usable with motion paused. The stamp on the review uses the suitcase’s destination design.
- **Review journey** shows the actual six scheduled instants before saving. Select a letter to compare the two local clocks. The first two normally share a map position. Editing a journey preserves named and custom openings. The saved journey, sharing and backup formats are unchanged.

### Adventure Book handoff

| | Previous work |
| --- | --- |
| Approved on staging | **21K.1C.1** · [Vinyl and folded voice letter](https://github.com/3eebu/DearTomorrow/commit/f066a0224ade014dddc3bf9f1025af7c8f66d8c5). Creative Direction approved the visuals. GitHub staging advanced from 21K.1B at `1e174bd` to `f066a02` by fast-forward. |
| Adventure Book branch | **21K.1C.3** · [Music box and gramophone](https://github.com/3eebu/DearTomorrow/compare/codex/21k1c2-cassette-radio...codex/21k1c3-music-box-gramophone) on `codex/21k1c3-music-box-gramophone`. Includes the cassette and radio from `4c36f3d`. |
| Adventure Book · finishing pass | Seven song players, film frames, [wrapped files](tests/wrapped-book.browser.cjs) and [shareable links](tests/book-gifts.browser.cjs). Review the phone Sound drawer, film playback and gift opening on real devices. |

## Adventure Book · making and giving a finished book

In Creative Studio → Media, choose Music card for a personal cover photograph or Waveform for an ink timeline. A song can switch between all seven designs. The classic ticket still works in older books. Film supports a poster chosen from the recording, an optional caption and reversible start and end points. Playing a film stops the page soundtrack.

Use Book options → Wrap as a gift. Preview the opening, choose the link lifetime and optionally set a password. Verified senders can create up to ten active links. Send the password separately. The [reader](src/app/memory-books/gift/page.tsx) opens without a recipient account or a library import. Manage links there or under My active links in the gift studio. Expiry and revocation block future visits. They cannot recall downloaded copies. A snapshot stays independent of library edits and book deletion.

Anyone can give a .dtgift file with the file reader address. Anyone with that file can read it. Newly prepared gifts [re-encode trimmed films](src/lib/gift-media.ts) including their audio and exclude hidden layers, templates and unused assets. A separate untrimmed use of a clip still shares that whole clip. Older files may contain full footage. Use Export backup for editable copies.

## 21K.1C.3 · Music box and gramophone for review

[Desktop reader](docs/review/21k1c3-reader.webp) · [Phone Sound drawer](docs/review/21k1c3-picker.webp) · [Music box](docs/review/21k1c3-box.webp) · [Gramophone](docs/review/21k1c3-gramophone.webp)

- Choose a player in Creative Studio → Media → Sound. Change a placed song in Properties or Media. The music box has its own finish. Vinyl and gramophone share the wood finish and centre photograph.
- The music box opens on play, holds its pose on pause and closes at the end. The [miniature renderer](scripts/render-music-box.cjs) bakes a 96-frame turn for the dancer. The gramophone uses the vinyl motor and a separate tonearm that follows the groove.
- The reader keeps playing when a resize leaves the current page in place. Turning a page stops its sound. The screenshots use a temporary guest book.

## 21K.1C.2 · Cassette and vintage radio for review

[Desktop spread and picker](docs/review/21k1c2-studio.webp) · [Personalised players](docs/review/21k1c2-personalised.webp) · [Phone drawer](docs/review/21k1c2-drawer.webp) · [Phone cassette](docs/review/21k1c2-cassette.webp) · [Phone radio](docs/review/21k1c2-radio.webp)

These are captures from the local optimized app with a fictional book. The [approved comparison sheet](docs/review/21k1a-board.png) guides the default sage shell, striped paper, burgundy enamel, brass handle and woven grille.

- In Creative Studio → Media → Sound, choose Vinyl, Cassette or Radio before adding a song. Select the body of a song already on the page to change its player in Media or Properties. The same clip keeps playing. A voice note still opens as a folded letter.
- In Properties, choose a shell, sticker, photo, lettering or radio finish. The photo and crop stay with the song while the radio is selected. A classic ticket is still available in Properties.
- The cassette key latches on play. The tape winds across the window as the song progresses. On the radio, press the left knob to play and drag the right knob up or down to change the listening volume. Arrow keys also work. Volume belongs to the listening session. The saved book carries the finish and lettering.
- Try seeking, switching styles during a song, undoing a change and reopening the book. Reduced motion keeps the time, tape balance and dial position readable without continuous reel spin or transitions. See [checks and limits](docs/PROGRESS.md#verified-development-behavior).

## 21K.1C.1 · Approved vinyl and folded letter

[Desktop Studio](docs/review/21k1c1-studio.webp) · [Phone vinyl](docs/review/21k1c1-vinyl.webp) · [Phone letter](docs/review/21k1c1-letter.webp)

Open Creative Studio → Media → Sound. Add a song or a voice memory. Use Properties to personalise it. Play on the page in Studio or Preview. Tap a letter’s underlined time to read its transcript silently.

## Earlier 21J.2 starting point

These are captures of the working editor with fictional guest content. Use them for proportions, lighting, controls and the space available on a real page. The current Media controls are the starting point for redesign. Earlier Studio images in `docs/review` predate this desk.

| Current view | Desktop · 1440 × 900 | Mobile · 390 × 844 |
| --- | --- | --- |
| A finished page with the stationery drawer open | [Open spread](docs/review/21j2-studio-desktop.jpg) | [Single page](docs/review/21j2-studio-mobile.jpg) |
| Media drawer with basic playable cards | [Selected film](docs/review/21j2-media-desktop.jpg) | [Song and film](docs/review/21j2-media-mobile.jpg) |

To reproduce the starting point, open **Adventure Book → Create a book → Open my book → Creative Studio → Media**. Use a separate guest profile and fictional content for review. The illustrated study and **Simple library** are two ways into the same collection.

## Stage 21K.1A · Approved visual direction

[Seven player designs](docs/review/21k1a-board.png) · [Desktop spread](docs/review/21k1a-desktop.png) · [Mobile editor and listening views](docs/review/21k1a-mobile.png)

Music and voice belong together under **Media**. A reader should see something the author left on the paper, understand how to play it and stay in the book. The author should be able to change the player without reimporting their recording.

The artwork above is a design reference. Implement each moving part separately. Keep a single player on the page for each sound and put alternatives in a style picker. Match the working editor's dimensions. The actual Sound drawer combines the two upload actions in the concepts.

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

The Sound drawer offers **Upload audio**, **Record your voice** and **Extract audio from video**. During review, uploaded and extracted sounds can become songs or voice memories. Reveal colour, artwork, handwritten labels and dedications after selection. Playback should begin with a reader action. Tie animation to actual playback and keep play, pause, seek and transcript controls usable without motion.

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
| 21K.1C.2 | [Cassette and radio](src/components/memory-books/portable-players.tsx) · [Picker](src/components/memory-books/player-picker.tsx) · [Browser checks](tests/portable-players.browser.cjs) |
| 21K.1C.1 | [Players](src/components/memory-books/illustrated-sound.tsx) · [Painted parts](public/study/sound) · [Shared playback](src/components/memory-books/voice-memory.tsx) · [Browser checks](tests/illustrated-sound.browser.cjs) |
| Existing media | [Clip card](src/components/memory-books/clip-card.tsx) · [Voice inspector](src/components/memory-books/voice-inspector.tsx) · [Voice player](src/components/memory-books/voice-memory.tsx) · [Shared objects](src/components/memory-books/creative-objects.tsx) · [Reader](src/components/memory-books/book-reader.tsx) |

**Compatibility.** Songs and films use `clipId` and `book.clips` with [file validation](src/lib/book-clips.ts) and a 6 MB input limit per clip. Voice memories use `voice.assetId` and `book.voiceAssets`, with [capture and conversion](src/lib/voice-capture.ts), [one-minute recordings](src/lib/book-voice.ts), the folded letter and four legacy styles and optional transcripts. Keep both paths compatible with saved books. The [document validator](src/lib/memory-books.ts) enforces a 30 MiB project budget including encoded media.

For implementation work, check [document operations](src/lib/studio-document.ts), [book storage](src/lib/memory-book-storage.ts) and [account media tests](tests/accounts-media.test.cjs). Verify undo, redo, copy, save, reload, preview, playback, return to editing and backup recovery. A cancelled import or failed recording must leave the last good book intact.

Guest data lives in browser IndexedDB for that origin. A different laptop, browser profile or local port can show a different guest library. Export a backup before moving guest work. Configured Supabase accounts have a separate [My Space flow](docs/ACCOUNTS.md). Git carries source and approved demo assets only. Keep secrets, personal media, private stories and real account data out of the repository.

## Remaining work

| Stage | Intended work |
| --- | --- |
| Journeys · review | Check the saved route, the six envelopes and the shared reader on physical devices. |
| Adventure Book · follow-up | Check Safari, mobile battery use and physical-device gift handoff. Optional additions include continuous soundtracks and crossfades. |

These are plans. Release readiness also depends on the [open verification list](docs/PROGRESS.md#unverified-release-work) and [staging runbook](docs/VERCEL_STAGING.md). Keep production deployment, payments and new paid services out of scope without explicit authorisation.

## Working across devices

1. Continue on the branch named for the task. Use the latest `staging` base for new work unless directed otherwise. Check the branch, remote, status and recent commits per [AGENTS.md](AGENTS.md). Coordinate one owner per area when sessions overlap. Use separate task branches for parallel edits and review against `staging`. A task branch becomes available on `staging` only after integration.
2. Use Node 22 and `npm ci` in a fresh checkout. For a local guest session run `npm run dev -- --hostname 127.0.0.1 --port 3172` and visit `/journey-letters` or `/memory-books` on that server. A loopback address belongs to the machine running it.
3. After edits, run `npm run typecheck`, `npm run lint` and `npm run build`. For Adventure Book changes run `node --test tests/studio.test.cjs tests/memory-books.test.cjs tests/book-physics.test.cjs tests/accounts-media.test.cjs`.
4. For Journeys, set `JOURNEY_URL` to the local origin and run both [browser checks](docs/JOURNEY_LETTERS.md#verification). For Adventure Book, set `STUDY_URL` to the local origin. Run [cassette and radio](tests/portable-players.browser.cjs), [illustrated sound](tests/illustrated-sound.browser.cjs), [sound](tests/study-sound.browser.cjs), [media](tests/study-media.browser.cjs), [workbench](tests/study-workbench.browser.cjs), [stationery](tests/stationery-motion.browser.cjs) and [binding](tests/binding.browser.cjs) scripts with Node as relevant. They use Playwright and Chromium. The sound and media fixtures use FFmpeg and FFprobe. Use `STUDY_PLAYWRIGHT` and `STUDY_CHROME` for non-default tool locations.
5. At a milestone, refresh **Pick up here** and the starter prompt with the last completed work, any unresolved issues and the next agreed step. Record implementation evidence in [progress](docs/PROGRESS.md). Share the branch, commit or review link, checks and any verified preview. Distinguish a GitHub push from a tested deployment.
