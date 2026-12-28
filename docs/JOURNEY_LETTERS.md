# Journey Letters

Open `/journey-letters` from the Letters page or the homepage creation menu. Enter two cities, their local departure and arrival times, and an optional dedication. Review the itinerary, then prepare six envelopes in the shared Letter Studio. The Opening view shows the sealed letters that are waiting, ready, or already opened.

## Illustrated globe (22B–22C)

The library opens on a rotating globe. The Lahore–London flight and boats are illustrative. Choose a city with Find a place, then Send a letter to prefill the arrival city and zone in the existing six-letter flow. My journeys jumps to the suitcase. There is no automatic dispatch from the globe.

Drag horizontally on touch screens, scroll vertically to reach the library, or use the arrow keys on the focused globe. Plus and minus zoom between 1× and 3×, Home recenters the view, and the motion button controls the scene. Reduced motion starts paused. Rendering stops when hidden. The globe uses WebGL with a Canvas 2D fallback.

- The surface is an original color treatment of [Natural Earth II, 1:50m, shaded relief and water](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-2/) (public domain). The map uses terrain colors, with illustrative trees and mountains anchored separately. It has no street-level or political boundary layer.

Painted mountains, forests, terraces and dunes turn with their regions. More details appear as you zoom. Drifting clouds, a banking plane and sailboats with wakes share the scene's motion control.

The globe opens in daylight. Select the moon to follow the approximate daylight boundary using the device clock in UTC. No location permission is needed. The night lights mark 840 cities selected from GeoNames cities15000 by population and geographic area. They are illustrative. Select the sun to return to daylight.

## Worldwide place search (22D)

Search on the globe or in either itinerary field. Try “Lahore”, “لاہور”, “Munich”, “München” or “Springfield IL”. Use the arrow keys and Enter to pick a result. On the globe, Home clears the selection and recenters the view. Select a result to fill the coordinates and civil time zone. Editing the name clears the old coordinates. If a place is missing, enter its name and check its time zone in the form.

The index adapts [GeoNames cities500 and admin1CodesASCII](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This snapshot has 238,033 entries across 246 country and territory codes. It includes alternate names, local scripts where supplied, and selected administrative seats. Coverage of small settlements varies. Country labels use English Intl.DisplayNames.

The browser loads one of 96 compressed files per search prefix and keeps up to four in memory. Matching runs locally. The site receives a file identifier derived from the prefix. No third-party search service receives the query. If a file cannot load, the 24 quick picks and manual entry remain available.

To refresh the index, extract cities500.txt and place admin1CodesASCII.txt alongside it. Run `node scripts/journey-places.cjs <directory>` using Node 22.18+ and run `node --test tests/journey-places.test.cjs` against the regenerated files.

## My journeys suitcase (22E.1–22E.2)

Scroll down from the globe or choose **My journeys**. Open the suitcase on the illustrated paper map, or choose **View as list** for the original library and backup importer. The map is decorative. Place search and geographical selections stay on the globe.

Letters shows progress across the six envelopes. Tickets lists saved itineraries by departure. Passport and Stamps use scheduled arrival times, with stamp dates shown in the destination time zone. These are views of the same saved journeys. Editing a schedule can change which entries appear. A stamp does not confirm physical travel or delivery.

Use Tab to reach the objects and Enter or Space to open one. Escape dismisses the dialog, then Escape closes the suitcase. Returning from a journey opened through the suitcase restores focus to the same object. The globe's pause control and the device's reduced-motion preference disable the entry and lid animations.

Each object lifts from its own position in the tray. The letters use a wax-sealed bundle, tickets slide out with a perforated stub, and Passport and Stamps open as two-page books where space permits. Compact screens show one page. Pausing motion or enabling reduced motion also skips these transitions.

Each arrival earns an illustrated stamp. The designs combine existing globe illustrations and sky colours based on the destination name. They are decorative, and different destinations can share a design. **Put on suitcase** selects one stamp for the closed lid. **Remove stamp** clears it. The selection stores only a journey ID in local storage for the current guest or space on this browser. It is separate from synced journeys and backups. If that journey is missing or no longer due, the sticker stays hidden. If storage is blocked, the selection lasts only while the suitcase stays mounted.

## Boarding pass and opening preview (22F)

[Desktop pass](review/22f-pass-desktop.webp) · [Desktop review](review/22f-review-desktop.webp) · [Phone pass](review/22f-pass-phone.webp) · [Phone review](review/22f-review-phone.webp)

Choose **Send a letter** on the globe or start a journey from the suitcase or list. The boarding pass also opens when you edit a saved itinerary. Enter the departure and arrival in each city’s local time. **Swap cities** exchanges the cities, coordinates and time zones while keeping the departure and arrival fields’ dates and times in place. Check the selected hour again if a clock repeats.

The postcard shows elapsed time once the two times form a valid flight. The distance is the approximate shortest distance across the globe between known points, rounded to kilometres. The painted landscape is illustrative. A route without coordinates can still be reviewed and saved.

Choose **Review journey** to see each opening. Select any row with a tap, click, Enter or Space to compare the same instant in the two cities. The red plane follows the elapsed portion of the flight. Times outside the flight clamp to its endpoints on the map, so Before You Leave and Takeoff usually share the departure marker. All six entries stay available in the list. The globe’s pause setting and reduced motion skip the flight animation.

**Edit details** takes you back with your entries intact. **Save journey** creates the journey. When editing, the preview includes any custom labels and times already saved in the opening schedule. Previewing an opening never unseals a letter or saves a change.

## Saved journey overview (22G)

Save the itinerary or choose a journey from the suitcase. In **Prepare letters**, select a numbered marker or its matching row to write, edit or preview the envelope. In **Opening view**, the same controls take you to the reader. A waiting letter shows its countdown. Choosing a marker never releases a seal by itself. Returning from the reader or editor restores keyboard focus to the control you used.

The map uses the globe’s Natural Earth terrain and the saved schedule, including custom openings. Nearby markers move apart for touch access, with fine lines pointing to the scheduled positions. The plane returns to scheduled progress after a replay. It does not track the physical flight.

## Recipient reader (22H)

Choose **Opening view** and select a marker or envelope. The ticket shows the same opening moment in the departure and arrival time zones, plus a custom zone if different. **Release the seal** opens the letter. Previous and next move between prepared envelopes without opening them. Back restores focus to the last envelope you visited, on the map or in the list.

Guest previews follow the device clock. In Our Space, a sealed letter that the server has withheld appears as a generic envelope. The reader requests a fresh copy once when its countdown expires, including on return to a hidden tab. **Check opening time** lets the recipient retry if the server still holds the letter. The recipient can read a released letter without changing the sender’s saved copy. No automatic message is sent.

Chrome coverage includes a guest clock change in both directions, page turns, touch navigation, reduced motion and returning to the map. A separate component check used simulated server responses. The local PostgreSQL policy test in `tests/accounts-policies.test.cjs` exercises two fictional accounts, a draft, a custom release, a fresh read and revocation. Hosted accounts and physical devices remain unverified for this stage.

## Sharing a journey (22I)

In **My Space → Journeys**, open a saved journey and choose **Review sharing**. Review who will see it and confirm using the button with their name. The recipient finds the journey in **Our Space**. The sender can choose **Return to this journey** to continue writing or **Keep private** to remove access. A guest backup contains every letter and is unsuitable for timed sharing.

Sharing reveals the itinerary, dedication, checkpoint names and times. Draft contents remain private. Sealed letters become readable at the scheduled time, including letters sealed after sharing. A new save changes what the recipient can read on their next refresh. Review the schedule before sharing. A previously opened sender form checks the current connection again before granting access.

The recipient reader refreshes the journey on reconnect, when the tab becomes visible and when the browser restores a cached page. It groups simultaneous wake events into a single read. The plane and countdown catch up to the local clock. The server decides which attachments to return. While online and visible it checks membership in the shared library every 30 seconds and on window focus. A confirmed revocation clears the reader. The server blocks new reads after revocation. Copies and data already delivered to a device cannot be recalled.

## Private attachments (22J)

[Desktop reader](review/22j-shared-desktop.webp) · [Waiting on mobile](review/22j-waiting-phone.webp) · [Photo and voice on mobile](review/22j-attachments-phone.webp)

Envelope two in the sharing test holds a draft photograph. Envelope four contains a different landscape and a one-second chime. The walkthrough checks both the database response and the reader API while the envelope is sealed. It saves a new opening time, hides the recipient tab, takes it offline and waits for the scheduled minute. On return it checks the photo, audio, transcript and remaining locked envelopes. The sender moves the opening back into the future. A simulated page restore verifies the reader hides the photo, voice and writing on the same envelope. Moving it back to a due time tests that simultaneous wake signals fetch the attachments once. The sender then removes access and tries an old sharing form after a partner change.

If playback fails, the reader opens the transcript when one is available and offers **Try playing again**. The reader uses the recording already delivered with the letter. Removing access stops new reads. A recipient may still have files they previously received.

### Repeating the check

- Run `node tests/journey-sharing.browser.cjs` with Playwright Chromium and WebKit installed. This starts Next on a temporary loopback port with PGlite and simulated Auth, PostgREST and Storage. The mobile WebKit build on Windows may lack audio playback. Use `--chrome-phone` to require complete playback and retry in a phone-sized Chrome window.
- For a dedicated Supabase development target, follow [the account test setup](ACCOUNTS.md). Set `DT_TEST_SUPABASE_HOSTED_REF` to its exact approved reference, then run `node --env-file=.env.local tests/journey-sharing.browser.cjs --supabase --chrome-phone`. The runner creates three fictional accounts without sending mail, checks direct Storage access as the recipient and as a guest, and removes the accounts and their journey files in cleanup. Keep the project secret in the environment. For a disposable loopback stack, use the three local test variables in [Accounts](ACCOUNTS.md) and run `node tests/journey-sharing.browser.cjs --supabase --chrome-phone`. Set `JOURNEY_SHOTS` to a directory to capture the walkthrough.
- On a physical iPhone, use separate fictional accounts on a protected HTTPS preview. Open a waiting envelope in Safari, lock the phone across the scheduled minute, then unlock and return. Check the same envelope opens, the photograph renders, audio plays and the transcript expands. Navigate away from the letter. Move the opening into the future on the sender device and use Safari’s Back button. Verify the envelope is closed again. Restore its due time and open it. Remove access on the sender device and confirm returning to Safari clears the letter and refreshing cannot retrieve it. Record the iOS version and the outcome.

## Scheduling and locations

The default envelope times are one hour before departure, departure, 20%, 50%, and 85% of scheduled flight time, and arrival. The editor lets the author rename each checkpoint and set a custom local time. Edits to a flight move its default times and keep explicit custom instants. Opening times must stay in sequence. A daylight-saving gap fails validation, and a repeated hour lets the author pick its first or second occurrence.

The itinerary form uses the same worldwide search and quick picks as the globe. Its route map uses public-domain Natural Earth land data. For other cities, enter a name and time zone, plus coordinates if known. Journeys with missing or coincident coordinates use a labeled schematic. The airplane follows elapsed scheduled time along an illustrated curve, and the six map stamps represent the envelopes. [GeoNames city export and attribution terms](https://www.geonames.org/export/) · [Natural Earth 1:110m land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/)

## Saving and recovery

- Journey Letters has a dedicated IndexedDB database with a lightweight itinerary catalog and one document per journey. A document contains the stable IDs and data for all six checkpoints. Each write updates the catalog and document in the same transaction, with a per-journey revision check for stale tabs. A failed save keeps the saved version and lets the author retry or export an unsaved letter from Studio.
- Export packages the six checkpoints, writing, stationery, and any supported attachments as a version 1 Journey Letters JSON backup. Import validates the entire journey and creates independently keyed records. Duplication copies the itinerary and writing into fresh drafts. Deletion requires confirmation and removes only the selected journey and its enclosed letters.
- The guest library holds 30 journeys per browser profile, with a 48 MB limit per journey. Each letter follows the shared Letter Studio limits. Guest journeys stay in the current browser. See [Accounts](ACCOUNTS.md) for My Space and shared journeys. A backup contains readable private data, and opening times follow the device clock. Automatic delivery and secure time locks are unavailable. An already-loaded page can work offline, with its map and fonts subject to the browser cache.

## Verification

Run `node --test tests/*.test.cjs` for model coverage, including date boundaries, daylight-saving transitions, invalid inputs, schedules, routes, letter states, and backups.

Run both browser checks with Playwright and Chromium against a local build. Set `JOURNEY_URL` to your loopback origin. Optional variables are `JOURNEY_PLAYWRIGHT`, `JOURNEY_CHROMIUM` and `JOURNEY_SHOTS`. Both scripts use fictional data and isolated profiles.

```sh
export JOURNEY_URL=http://127.0.0.1:3000
node tests/journey-letters.browser.cjs
node tests/journey-ticket.browser.cjs
```

The itinerary suite checks the globe handoff, swapping cities, elapsed times, the six openings, clock comparisons, editing, validation, repeated hours, keyboard navigation, long names and the schematic map at 1440, 820, 390 and 320 pixels. The model tests also compare the preview with the saved schedule across the international date line and after an edit to a custom schedule.

### Earlier verification

An earlier optimized build passed checks in Edge at 1440, 820, 390, and 320 pixels. They covered keyboard and touch opening, reduced motion, route replay, drafts after refresh, opened letters restored from backups, multiple journeys, a simulated quota error, stale tabs, and Letter Box isolation. A manually entered journey saved with the network disabled after the page loaded. Review captures cover Lahore–London, London–Paris, and a Tokyo–San Francisco crossing. All seven site routes responded, the existing Letters and Memory Tree browser suites passed, and lint, type checking, the build, and all 72 model and regression tests passed.
