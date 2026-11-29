# L1 architecture decision

## Renderer decision

Keep the source of truth independent of the drawing API: a registered 2.5D scene graph with painted color, occlusion, receiver and pose assets. Use SVG groups with raster textures and a few projected surfaces for the first interactive slice. This preserves the same fur strands and painted grain seen in a flat still while giving each subject its own local coordinates. Compare the [same chair and desk rendered three ways](evidence/renderer-comparison.jpg) and the [timing samples](evidence/renderer-comparison.json). The isolated A/B/C draws the same two textures with the same moving chair and camera crop. At this scale the measured frame intervals are too close to justify a GPU engine on speed alone.

| Approach | Fit to this specific painting | Decision or experiment |
| --- | --- | --- |
| Flat raster, DOM image layers | Strong overview fidelity. CSS transforms work well for coarse layers. Hit regions for a chair with holes, drawer inner walls and window aperture require additional geometry. | Measured baseline and possible still fallback. A flattened room cannot reveal hidden surfaces by itself. |
| Pure SVG and textured SVG | Outlines and gradients alone lose the paper, fur and embroidered edges. Painted images inside transformed groups retain these details; paths provide registration, precision masks and keyboard hit regions. | Working L1 renderer. One camera transform covers every child. Static paint has no JavaScript idle loop. [SVG viewBox](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/viewBox) |
| Canvas 2D | With identical textures this is visually close in the comparison. Manual redraw, hit testing, semantic controls and dirty-region bookkeeping become application responsibilities. | Measured small compositing alternative; retain as an option for effects passes. |
| PixiJS / WebGL | Batched textured quads and meshes suit a large atlas of spines, moving vegetation and cats. Alpha transitions, filters, render targets and large textures impose real costs on low-memory devices. | Candidate for the future dynamic pass. Port the same scene data only if profiling on physical phones shows a bottleneck or mesh light quality warrants it. No Pixi benchmark claimed. [PixiJS performance guidance](https://pixijs.com/8.x/guides/concepts/performance-tips) |
| Real-time 3D | Geometry handles dimensional travel and self-occlusion. Unpainted wood or physically smooth fur would diverge from this reference. Perspective-mismatched objects would stand out against a fixed camera. | Consider a limited projected drawer or door model at L4. Compare highlight and silhouette at mid-travel before accepting a live 3D pass. |
| Illustrated pre-rendered 3D | Painted materials, angle-matched renders and transparent pose sets can supply a convincing open box or turning book with stable painterly detail. Rotation is constrained by authored views and textures. | Strong candidate for L4 hardware and L5 book transition; combine generated depth maps with artist-reviewed poses. |
| Skeletal meshes and painted frames | A small mesh suits subtle ear movement, fabric or tail curves. Large pose changes need new occlusion silhouettes and drawn frames. | Author resting/waking key poses before committing to a cat rig. Three.js supports weighted skinned meshes where actual depth matters. [SkinnedMesh](https://threejs.org/docs/pages/SkinnedMesh.html) |
| Shader light and hybrid passes | Local receiver masks, normal hints and separated highlights preserve the source brushwork. A global hue overlay also recolors lit glass and deep wood alike. | Defer shaders until neutral material plates exist. Add bounded per-surface lighting and a fallback paint key. Budget texture dimensions and rehydrate after GPU context loss. [WebGL guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) |

The first milestone measures compositing and interaction for a small number of objects. It does not measure a simulated 112-object world. A future renderer trial must reuse identical artwork, input traces, zoom levels and viewport, report cold decode, p50/p95 frame intervals, long frames and memory pressure, and include one physical iPhone and one mid-range Android.

## Scene structure and perspective

The [inventory](asset-manifest.tsv) is a parent-linked tree. The important paths are:

```text
room
  window recess → aperture → outdoor sky, ridges, forest, lake, atmospheric passes
                → mullions, panes, glass, curtain, tie and sill
  floor → desk carcass → drawers → liner, pull, referenced contents
                      → top surface → vase → replaceable flowers
                                    → saucer → cup → liquid → steam
  floor → bench → seat → textiles and resting cat
  floor → bookcase → shelf surfaces → canonical book references, gift box and objects
  floor → round rug → second resting cat
  floor → writing chair → cushion, shawl and fringe
  front foliage and aperture-edge masks
```

Use top-left reference pixels with positive x right and y down. The overview viewBox is 1670 × 941. Runtime nodes hold local anchors. A child world matrix equals its parent's matrix multiplied by its local transform. Convert pointer coordinates through the inverse world/camera transform before picking. The L1 SVG executes these transformations directly. Background crop is shared by every node. Camera scale is uniform. Mobile overview retains the whole composition; object focus uses a closer crop on narrow screens.

For future movable objects, author calibrated surface quadrilaterals. Useful provisional tabletop corners are (44,667), (622,582), (815,642), (242,741). The top drawer's front runs from approximately (281,753) to (433,727). Its outward guide travels (+61,+31). The seat plane, shelf lips and rug each need an independent calibration. A single vanishing point gives poor results across the illustrated desk and bench. Use a homography from local surface UV to its four measured corners; a vase has its own upright pose, with only its *contact point* projected onto a support. Keep width, scale and yaw within the socket's approved interval. Intersect the object's footprint with the allowed polygon before committing a move. Keep a painted depth ordering for crossing silhouettes and add mask exceptions for shelf lips, stems behind vase rims and pet paws tucked into cushions.

## Scene document and storage contract

The study uses a small typed [scene](../../src/components/living-world/scene.ts) and in-memory React state. The following is the **proposed persistent contract** for L4–L10.

```ts
type RoomDocument = {
  schemaVersion: 1; assetCatalogVersion: string; revision: number;
  instances: Instance[]; containers: Container[]; recovery: InventoryRef[];
};
type Instance = {
  id: string; asset: string; variant: string; parentId: string | null;
  socket: string; uv: [number, number]; pose: string; scale: number; depthSlot: string;
  visible: boolean; materialKey?: string; lightState?: string; containerId?: string;
};
type InventoryRef =
  | {kind: 'decoration'; instanceId: string}
  | {kind: 'memory'; workspace: 'books'|'letters'|'trees'|'journeys'; documentId: string; childId?: string};
type Container = {id: string; instanceId: string; displayName: string; slots: InventoryRef[]};
```

Keep stable IDs, pivot, hit silhouette, UV surface, permissible transformation ranges, foreground masks, receiver maps, admitted child types, depth bands and focus framing in versioned catalog assets. Instance documents refer to them. Use child IDs for a journey checkpoint or photo within a tree only when the parent read authorizes that child. Never store memory payloads or access credentials in this document. Keep UI selection, focus history and fractional drawer opening ephemeral. A stored preference for an open drawer must never authorize its contents.

Validate parent existence, cycles, slot capacity, allowed placement, duplicate IDs and catalog versions before applying a batch. A move between containers updates both references once. Removing a container first moves its references to recovery in the same revision; cancellation leaves both original lists intact. A revoked reference becomes unavailable and can be removed from the layout; its removal never mutates the canonical memory. Use expected-revision writes, pause on conflict, retain a recoverable local draft, rebase compatible edits for review and retry idempotently. A room reset operates on room instances after confirmation. It must never call a book or letter deletion endpoint. Threat boundaries and conflict behavior must be tested before enabling cloud writes.

## Lighting and shadows

Author separate ambient color, material tint, local occlusion, sun-facing mask, near-emitter response and foreground silhouette per promoted object. The sunset window supplies a broad left-to-right key. The lamp pools light on the near desk; candle light reaches the saucer and its neighboring glass; the lantern and dome primarily warm the top shelf and nearby plaster. Keep glass reflections in front of contents, with shadow masks behind the receiver. Rough fabric diffuses the highlight and varnished wood responds along its grain.

The complete daylight system needs neutral albedo and shadow-free backgrounds for moving items. Key sun angle, ambient sky and room bounce at dawn, morning, noon, afternoon, sunset, dusk and night. Interpolate in linear light, clip each contribution to the correct receiver, and soften distant cast shadows. Keep contact shadows attached to feet and flowerpots as parents move. Weather operates behind the glass; rain on the pane is a separate, nearer pass. Reduce or suspend animated passes when offscreen, hidden or reduced-motion is enabled. L1 has fixed painted sunset light, separate cat/vase contacts and a travel-dependent drawer shadow.

## Camera, selection and interaction

Object focus is a local point plus a zoom bound. Resolve the point through its hierarchy, select the mobile/desktop crop, clamp translation to room edges and animate the single parent transform. Interrupt from the visible pose. Keep a previous-view stack and a direct return to overview. Directly hit each cat independently and offer the same destinations as normal buttons. Give keyboard users visible focus and support Enter, Space and Escape. Use a native HTML inspector outside the scene. Open Studio without trapping focus; when dismissed by Escape return focus to its toggle. The Collection stays reachable with normal navigation.

L1 draws the drawer front, contact shadow, interior, textile liner, rails, fixture and side as distinct layers. Movement is reversible mid-travel. Only this small group requests frames while moving; camera movement uses a CSS transition. Later add focusable drawer items, explicit close/return affordances, collision-constrained relocation, and a dismissible book-pull sequence that hands control to the existing reader. Keep the real reader entirely responsible for pages, input and reading state.

## Pets

Give each pet a stable identity, name, appearance catalog key, coat/eye/accessory variant and rest socket. The two starting sockets are the bench and the fluffy rug. Each authored pose has a support footprint, eyes, ears, tail root, shoulder and spine landmarks. Mask the static support and keep a ground shadow separate. L1 provides two individually selectable sleeping figures. No behavioral simulation is claimed.

For L7, build a pose graph from sleep to stir, awake, sit and stand. From standing allow a supported walk, stretch, groom or settle. Use authored opening/closing eye and expression frames; limit mesh motion to small regions like the flank, ear and tail. Legs use contact phases and tested waypoints with correct occlusion behind the chair. Preserve the silhouette of the face when the torso breathes. Each cat has its own idle clock and interruption points; a gentle petting response should yield back to rest. Test tabby and ginger first, then compatible Persian, Shorthair, Ragdoll and Siamese variants against the same rest footprints. Reduced motion selects still poses. There are no care penalties or attendance obligations.

## Platform integration boundary

- **Books.** Guest Collection and reader already exist under `src/components/memory-books` with IndexedDB in `src/lib/memory-book-storage.ts`. The account summary type is `LibraryItem`; `dt_library` and `MemoryPage` gate access. Resolve shelf references from the current authorized summary list. Fetch the chosen record through the existing read path at open time, validate it and hand it to `BookReader`. A summary may lack cover art; use a neutral spine until an explicitly authorized cover projection exists. Handle overflow by paging shelf slots, and show physical empty shelf space for empty libraries.
- **Letters and journeys.** Use the server's read result, `locked`, `opens` and per-checkpoint gates already consumed by `MemoryViewer`. Only emit an arrival after a fresh, authorized eligibility check for that specific content. Ambient clock changes can request a recheck; only the server unlocks a letter. Keep a bounded delivery slot plus an inbox count based on eligible items. Beginning the focus/seal/unfold sequence still requires an authorized fresh read before revealing the paper. Return to the existing LetterReader or Journey experience; drawer organization stores a reference.
- **Photographs and tree memories.** Memory Tree is the current name of the relationship timeline. Gate a child photo through its existing parent document and current reader permissions, including ownership, active pairing and explicit sharing. Residential frames and gift receipts do not create or extend access. Keep private media in the existing private storage path. Never bake thumbnails, titles, note content or signed URLs into public atlases, scene saves, analytics or static pages.
- **Freshness and revocation.** Revalidate on entry, focus, session changes, item open and a relevant invalidation event. An event signals that the view may have changed, not permission to read. Discard stale responses by session/sequence. On denial, logout or partner change, release private textures/object URLs, clear memory buffers and remove inaccessible inscriptions and thumbnails. Fail closed on network errors and leave editor drafts in their existing workspace. Use the current private/no-store route. Do not preload underlying letters before their server-gated date, including as textures.
- **Isolation in this branch.** The fixture scene has no cloud adapter, account identifiers, IndexedDB writes or storage migrations. A visit does not import a guest memory. Existing Collection, Studio and reader are still available at their original routes. Real account integration is a later milestone with separate two-account, timing, private-media and revocation tests.
