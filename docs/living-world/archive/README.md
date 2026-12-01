# Dear Tomorrow experimental archive

Frozen on December 1, 2026. The Living World, Library Studio and Living Landscape experiments are paused indefinitely. Dear Tomorrow launch work continues on its own branches. Reopening an experiment requires a new product decision.

## Frozen revisions

| Archive | Branch | Revision |
| --- | --- | --- |
| `archive/living-world-l2.1` | `codex/library-studio-rd` | `24587c0a710a10480afcbd8bbc25ece5d4e00733`, the verified L2.1 implementation |
| `archive/living-world-handover` | `codex/library-studio-rd` | This archival handover and the added source and evidence files. The annotated tag identifies the exact archive commit. |
| `archive/living-landscape-rd` | `codex/living-landscape-rd` | `1fa2c6fbadc9d8c82136579829f83c5ec6fba14c`, the frozen branch head. The landscape renderer was introduced at `f22c580`. |

The handover branch holds the recovered landscape source and browser evidence together with the room archive. The landscape tag retains the code and generated textures at their verified revision. Either experiment can be checked out without merging into a launch branch.

## Living World and Library Studio

L1 proved layered painted objects, camera focus, a keepsake drawer, alternate flowers and vessels, and keyboard and touch controls. L2 rebuilt the empty architecture and furnished room from independently rendered components. The Studio lists 204 entries and there are 31 separate fictional books. It can inspect or hide objects, move example books between shelves, and show separate cabinet, drawer, chest and gift parts. L2.1 improved the mountain and cloth artwork, added lighting and shadow refinements, and sped up camera travel on emulated narrow WebKit using a transient frame. The restored live SVG continues to render the independently editable scene. [L1 and recording](../README.md) · [L2 catalog and verification](../l2/README.md) · [L2.1 close-ups and measurements](../l2-1/README.md)

The room is a fixed-perspective study. Cabinet and chest motion use prepared poses. Real Memory Book loading, room and container persistence, authoring and retrieval of real keepsakes, physically accurate relighting, animal rigs and free camera movement are incomplete. Real iPhone performance remains unmeasured. The next milestone would review and generalize interactions. Later gates cover storage, the actual bookshelf and reader, Letters, pets, atmosphere, Room Studio and persistence before production polish. [Historical roadmap](../ROADMAP.md)

## Living Landscape

The WebGL 2 study combines painted mountains and cloud textures with generated branches, instanced leaves and meadow details. It demonstrates seven selectable growth stages, independent wind, daylight, sunset and night, pause and a static painting fallback. It reads no saved memory records. The approved static landscape and the interactive Memory Tree are separate from this study. [Renderer and limitations](https://github.com/3eebu/DearTomorrow/blob/1fa2c6fbadc9d8c82136579829f83c5ec6fba14c/docs/LIVING_LANDSCAPE_EXPERIMENT.md)

The procedure uses a fixed viewpoint and stage morphs. Continuous, art-directed growth, persistent leaf identity, fully modeled lighting and the launch integration are incomplete. Physical Safari, thermal cost and battery use remain unmeasured. A future review would compare stage silhouettes and canopy diversity with the painterly master before deciding whether to retain any rendered layers.

## Sources and evidence

| Material | Location |
| --- | --- |
| Approved Sunset Mountain Reading Nook and original room artwork | [L1 lossless PNG masters](../../../art/living-world/l1) |
| Empty room, books, furniture, separate storage, foliage, high-resolution textiles and L2.1 art | [L2 lossless PNG masters](../../../art/living-world/l2) |
| Archived alpine reference and related artwork studies | [Archive art](../../../art/living-world/archive). The alpine PNG matches the two identically hashed copies in the founder's downloads. |
| Layout reference | The original `Dear Tomorrow Memory Tree Meadow.png` remains local in the founder's Downloads because its account bar identifies the signed-in user. The underlying [alpine artwork](../../../art/living-world/archive/alpine-meadow-reference.png) is archived in Git. |
| Room runtime, masks, scene, and routes | [Runtime WebPs](../../../public/living-world) · [Room engine](../../../src/components/living-world) · [Development route files](../../../src/app/lab/living-world) |
| Room tooling and full manifest | [Processed asset manifest](../asset-manifest.tsv) · [L2 exporter and browser tools](../../../scripts/living-world-l2) · [L2 regression tests](../../../tests/living-world-l2.test.cjs) |
| Room video, browser runs, reviews and working copies | [L1 walkthrough](../evidence/room-walkthrough.webm) · [L2](../l2/evidence) · [L2.1](../l2-1/evidence) · [Selected working evidence](room-study-evidence) |
| Landscape runtime, original implementation and capture tools | [Six extracted textures](https://github.com/3eebu/DearTomorrow/tree/1fa2c6fbadc9d8c82136579829f83c5ec6fba14c/src/app/memory-tree/experiment/art) · [Runtime master](https://github.com/3eebu/DearTomorrow/blob/1fa2c6fbadc9d8c82136579829f83c5ec6fba14c/public/memory-tree/environment/master.webp) · [Texture exporter](https://github.com/3eebu/DearTomorrow/blob/1fa2c6fbadc9d8c82136579829f83c5ec6fba14c/scripts/prepare-landscape-study.cjs) · [Browser recording and measurement tool](https://github.com/3eebu/DearTomorrow/blob/1fa2c6fbadc9d8c82136579829f83c5ec6fba14c/tests/living-landscape.browser.cjs) |
| Landscape raw evidence | [Desktop, phone and seven stage captures](landscape-evidence) · [Raw timings](landscape-evidence/measurements.json) · [Original WebM](landscape-evidence/living-landscape.webm) · [MP4 review copy](landscape-evidence/living-landscape.mp4) |

The exported generator masters in the local tool cache were matched byte for byte against the tracked room masters. Small contact sheets and intermediate resize copies can be regenerated. Downloaded layout references with account details, site secrets, local account state and Next.js build output stay outside this archive. If the original account-bearing layout reference must be retained off-device, copy it to a private backup. The playable artwork, code and recordings have Git copies.

## Local reproduction

Use Git, Node.js 22, and npm. Both lockfiles use Next.js 16.4.6 and React 19.3.1. Neither experiment needs a Supabase project or private environment values. Playwright plus installed browser engines are optional for evidence reproduction. Chromium or Edge can run both studies. Playwright WebKit is required to reproduce the room's WebKit comparison. The landscape study needs WebGL 2 to animate and has a still fallback.

Create separate worktrees from a clone of the canonical repository. These commands open the archived code in detached review worktrees.

```sh
git fetch origin --tags
git worktree add --detach ../dear-tomorrow-room-archive archive/living-world-handover
git worktree add --detach ../dear-tomorrow-landscape-archive archive/living-landscape-rd
```

Run `npm ci` from each respective worktree.

| Worktree | Development command | Open |
| --- | --- | --- |
| Room | `npm run dev -- --hostname 127.0.0.1 --port 3174` | `http://127.0.0.1:3174/lab/living-world/reconstruction`. L1 is at `/lab/living-world`. |
| Landscape | `npm run dev -- --hostname 127.0.0.1 --port 3175` | `http://127.0.0.1:3175/memory-tree/experiment`. The ordinary page is `/memory-tree`. |

For the room, use the review scripts and `ROOM_PLAYWRIGHT`, `ROOM_BROWSER` and `ROOM_EVIDENCE` settings described in the [L2.1 report](../l2-1/README.md). For the landscape, set `MEMORY_TREE_URL=http://127.0.0.1:3175`, use a fresh folder for `MEMORY_TREE_SCREENSHOTS`, and run `node tests/living-landscape.browser.cjs --record`. The harness also accepts `MEMORY_TREE_PLAYWRIGHT` and `MEMORY_TREE_CHROMIUM`. The linked reports describe the remaining optional artwork scripts.

## Production isolation and resumption

Both branch configurations disable automatic Vercel Git deployments by branch name. The experimental page components call `notFound()` outside development. The archive verification uses local builds of the exact tagged implementation trees. [Local route results](verification.json)

When the founder reopens the work, start from the matching archived research branch and compare its state against the tag. The handover tag adds documentation and media only. Keep experiments separate from `main`, `staging` and `codex/pre-launch-refinement`. Keep any successor research branch excluded from Git-triggered deployment before pushing it. Review the evidence and limitations before authorizing the next milestone.
