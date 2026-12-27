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

## Scheduling and locations

The default envelope times are one hour before departure, departure, 20%, 50%, and 85% of scheduled flight time, and arrival. The editor lets the author rename each checkpoint and set a custom local time. Edits to a flight move its default times and keep explicit custom instants. Opening times must stay in sequence. A daylight-saving gap fails validation, and a repeated hour lets the author pick its first or second occurrence.

The itinerary form includes 24 quick picks and the arrival selected on the globe. Its route map uses public-domain Natural Earth land data. For other cities, enter a name and time zone, plus coordinates if known. Journeys with missing or coincident coordinates use a labeled schematic. The airplane follows elapsed scheduled time along an illustrated curve, and the six map stamps represent the envelopes. [GeoNames city export and attribution terms](https://www.geonames.org/export/) · [Natural Earth 1:110m land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/)

## Saving and recovery

- Journey Letters has a dedicated IndexedDB database with a lightweight itinerary catalog and one document per journey. A document contains the stable IDs and data for all six checkpoints. Each write updates the catalog and document in the same transaction, with a per-journey revision check for stale tabs. A failed save keeps the saved version and lets the author retry or export an unsaved letter from Studio.
- Export packages the six checkpoints, writing, stationery, and any supported attachments as a version 1 Journey Letters JSON backup. Import validates the entire journey and creates independently keyed records. Duplication copies the itinerary and writing into fresh drafts. Deletion requires confirmation and removes only the selected journey and its enclosed letters.
- The library holds 30 journeys per browser profile, with a 48 MB limit per journey. Each letter follows the shared Letter Studio limits. Personal data stays in the current browser. A backup contains readable private data, and opening times follow the device clock. Automatic delivery and secure time locks are unavailable. An already-loaded page can work offline, with its map and fonts subject to the browser cache.

## Verification

Run `node --test tests/*.test.cjs` for model coverage, including date boundaries, daylight-saving transitions, invalid inputs, schedules, routes, letter states, and backups.

Run `node tests/journey-letters.browser.cjs` against the local preview. Optional variables are `JOURNEY_URL`, `JOURNEY_PLAYWRIGHT`, `JOURNEY_CHROMIUM`, and `JOURNEY_SHOTS`. The script uses fictional data and isolated browser profiles.

The production checks passed in Edge at 1440, 820, 390, and 320 pixels. They covered keyboard and touch opening, reduced motion, route replay, drafts after refresh, opened letters restored from backups, multiple journeys, a simulated quota error, stale tabs, and Letter Box isolation. A manually entered journey saved with the network disabled after the page loaded. Review captures cover Lahore–London, London–Paris, and a Tokyo–San Francisco crossing. All seven site routes responded, the existing Letters and Memory Tree browser suites passed, and lint, type checking, the build, and all 72 model and regression tests passed.
