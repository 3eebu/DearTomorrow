# Name Place Animal Thing

## Reference playthrough

The reference was the [public game](https://nameplaceanimalthing.online/). Checks used disposable test nicknames and isolated Chrome sessions in our own rooms.

| Area | Observed |
| --- | --- |
| Navigation | Opened instructions, toggled sound, tried cancellation on both forms and closed a lobby. |
| Setup | Checked that a blank nickname blocked creation. Switched to seven and ten rounds, removed a default category and selected an optional one. |
| Invites | Created a room, saw copy confirmation and joined from a second session. A malformed code stayed on the join screen. |
| Race | The first submission stopped both players and saved the unfinished sheet. |
| Peer review | Both players saw the other sheet. Matching answers received five points. Adjusting a score changed the standings. |
| Self review | Played five rounds, let one run to the 60-second limit, submitted scores, and advanced both players. |
| Results | A 25–25 finish named one winner. Play Again returned both players to their original lobby. |

The checks cover the normal public flows. Audio output, full seven- and ten-round playthroughs, maximum rooms, every category combination, other browsers and physical devices were outside this run.

## Hadu’s Arcade checks

The game uses original artwork, interface and code. A tie awards a shared win. The host can reopen the lobby or the group can agree to replay directly. A race requires a completed sheet to stop the clock early. Blank entries are collected on timeout.

Run `node tests/categories.test.cjs` to check scoring, malformed data, letter rotation and rematches. Run `node tests/categories.browser.cjs` against the local build on port 3235 or set `GAMES_URL` to the testing origin. The script uses the project's existing Playwright and Chromium environment variables. Set `CATEGORIES_LONG=1` to include a three-player match with a real timeout and a room reset after one player leaves.

The host runs the match. Closing the host tab ends play. Codes identify temporary public Realtime channels, so players should use nicknames and avoid sensitive answers. Scores belong to the match only. Reviewers decide whether answers fit the categories.
