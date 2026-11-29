# Reading the painting

The supplied image measures 1670 × 941. The arch takes up roughly the left half of the room. Its near-black mullions interrupt a blue-violet ridge, a low pale sun and bands of pink cloud. The brightest *large* shape is outside. Inside, small points of light on brass, glaze, candle glass and gilded spines lead the eye from the lower-left desk to the upper-right lantern. Turning every brass surface equally bright would flatten this hierarchy.

The front edge of the desk rises toward the right. Its broad top reveals the ellipses of the saucer and ink bottle. The bench recedes behind it and the chair masks the join. The carved heart and the gaps between the chair slats matter as much as the silhouette. A dark contour at the edge of the shawl separates the embroidered cloth from varnished wood. At the bottom edge the chair, rug and blurred flowers continue outside the picture.

The bookcase balances the window with a dense, upright mass. Its shelf lips project in front of the books. The wrapped box interrupts the vertical rhythm. Curved outlines recur at different scales in the window, lamp shade, teacup handle, chair carving and backs of the sleeping cats. The bench cat reads against coral fabric and blue pillows. The ginger cat sits lower in warmer light with a thin band of ivory rug separating its paws from the floor. Their different footholds and cast shadows make them feel like inhabitants.

The vines soften hard architectural lines. Purple hanging racemes read in silhouette against the sky, near flowers interrupt the desk edge, and the white stems at right break the shelf's dark end panel. Preserve these deliberate overlaps. Navigation and editing controls live on the paper outside the painting.

## Production inventory

[asset-manifest.tsv](asset-manifest.tsv) contains 112 registered entries. Each row supplies stable ID, parent or mounting surface, approximate reference bounding box in pixels, art profile, hidden-surface request and variant/interaction brief. Parent IDs define the hierarchy; rows for repeated architecture, shelf volumes and pulls specify production families. Each actual placed volume, pull, pane, clip and door receives its own instance ID and attachment socket. The crown stack and printed photos are set dressing in the L1 plate. The registrations at the casement and lower cabinets are provisional pending close-up source art. Night objects are called out separately from visible sunset evidence.

Read each row together with its profile and the following shared delivery contract. The combination supplies the production request for that object. A bounding box is an estimate of its visible silhouette, **not** an instruction to crop away obscured parts.

| Profile | Master and transparent passes | Perspective, shadow and focus detail | Runtime and animation states |
| --- | --- | --- | --- |
| shell | Opaque room shell plus clean wall, floor, ceiling, trim and aperture mattes | Registered room camera, full hidden surfaces. Separate long window-bar shadows and floor receiver. 2× plate goal; 3× detail tiles for promoted zones | Opaque WebP tiers; stationary architectural variants |
| timber, furniture | RGBA structure, clean surface, front lip/occluder, joinery, socket map | Match local edge family, contact and directional cast separate. 3×-4× grain and joinery for detail views | Alpha WebP, masked finish variants. Supported poses only |
| container | Closed face, complete box with floor, inner sides, back, lip, liner, knob, actual cavity | Calibrate travel axis or hinge with visible thickness. Separate rail/contact shadow and front shadow; 4× for open view | Alpha textures on projected planes or angle-matched frame sequence; closed, opening, open, closing |
| ceramic, metal, glass | Empty opaque body or alpha shell; interior/rim and foreground lip, highlight and mounting socket | Elliptical foot and rim registered to local plane. Separate contact, edge highlights and emissive response. Glass needs transmissive regions; no opaque white matte | Straight-alpha WebP with optional light/occlusion masks. Matched silhouette and material set |
| botanical | Separate floral mass, narrow stem group, exposed leaf tips and socket mask | Resolve individual petals at 3× focus; lower stems disappear behind the vessel's front lip. Diffuse shadow on nearby surface | Trimmed alpha WebP, grouped mesh or sparse pose frames. Still, breeze, settle |
| cloth | RGBA cloth, fringe, reverse face where revealed, folds and occlusion mask | Fit support surface; shadow beneath cushion separate from embroidered pattern; include 4× seam/tassel detail | Alpha WebP, alternate fabric or arrangement, authored settling poses |
| landscape, sky | Overscanned sky, cloud and terrain bands with aperture matte supplied by the architecture | Independent depth bands and atmospheric color keys. Retain distant snow and river shape even in close window view | Opaque sky or alpha WebP bands; sparse drift, localized ripple and depth haze |
| atmosphere, light | Alpha plume or emitter, local receiver masks and calibrated intensity ramp | Flame/corona distinct from light cast onto sill, wall and glass. Matte respects front occluders | Small alpha atlases or bounded effect mesh. Off, on, idle, transition |
| photo, book, record | Full empty mount/shelf support; individual trim, backing or spine; fictional editorial insert for R&D | Angle-correct image quad or cover mesh with edge lip and contact shade. Reader supplies real high-detail content after authorization | Generic public fittings only. Delivered content and optional thumbnails use the private platform path |
| pet | Full clean silhouette and fur fringe, closed/rest/wake poses, eyelids, ears and tail; matte separate from rest socket | Individual forepaw contacts, coat-specific shading and neutral body tones. 4× facial detail for focus | Premultiplied-at-upload color sprites, compatible mesh and hand-painted state atlases; first study pose is sleeping |
| detail | Separate ornament, pins, clip or insert with full surface behind it | Work in parent perspective. Small contact and raised-edge response; 3× detail for selected objects | Trimmed alpha WebP, optional independent accessory or finish |

## Art provenance and delivery

The reference is the user-supplied **Sunset Mountain Reading Nook**. The lossless PNGs in [art/living-world/l1](../../art/living-world/l1/) retain the reference plus five outputs from the built-in image generator. Their origin is recorded for this private R&D review. Production rights and source-art approval belong at L2 sign-off.

The room plate reconstructs the missing desk apron, far desk leg, bench boards, patterned rug, lit floor, tabletop, seat and fluffy rug. Two separate cat portraits, one chair, two arrangements and two vessels are actual painted runtime assets. Chair upholstery and shawl share the L1 chair sprite. The drawer front is cut from the registered plate; a dark recess replaces its closed outline in the base. The liner and folded study note are engineering stand-ins for bespoke interior paintings. The entire outdoor vista and the majority of the props still share a single plate.

### Generation instructions used

- **Clean plate.** Preserve the exact viewpoint, crop, perspective and architectural edges. Remove the entire foreground chair, shawl, cushion and legs, both sleeping cats and the bouquet with its far-left vase. Continue the desk apron, paneled bench, wooden floor, rug, tabletop, bench cushion and fluffy rug. Preserve all other furniture, sunset light and texture.
- **Chair.** Isolate the foreground heart-back writing chair as a transparent sprite. Keep the oblique left-facing seat, engraved wood, open heart, embroidery, pink cushion and individual tassels. Complete the feet. Leave transparency between the legs and slats, with no cast shadow or background.
- **Botanical atlas.** Four isolated cells in a transparent two-by-two sheet. Upper row contains pink cosmos and lavender, each narrowed to a central stem bundle; lower row contains an empty ivory rose-patterned two-handled porcelain vase and an empty fluted teal celadon vase. Match the slightly elevated viewpoint and golden upper-left sun. Keep gutters and remove labels and extraneous shadows.
- **Botanical matte repair.** Preserve the four registered objects on a perfectly uniform opaque blue screen, including the gaps between stems and handles. Remove the neutral fringe from the first atlas and retain the original highlights. This is the keyed master used by the exporter.
- **Pet atlas.** Two isolated sleeping adult cats facing left in separate cells. Window-bench charcoal tabby with cream paws; orange and white piebald rug cat. Match the illustrated coat, closed eyes and light direction. Preserve transparency, without cushion, rug or cast shadow.

Build the runtime set with `node scripts/living-world-art.cjs` after installing locked dependencies. The script registers the generated 1670 × 942 plate to the reference's 1670 × 941 grid, extracts the previously closed drawer face, trims and downsamples the sprites and recovers transparent botanical edges from the blue-screen revision before resizing. The earlier soft-matte atlas remains a source study. PNG sources live outside the public directory. Runtime textures live in [public/living-world/l1](../../public/living-world/l1/). Avoid resampling an exported WebP to create a detail master.

### L2 art order and review

1. Paint a clean architecture plate devoid of *all* furniture, plants, ornament, pets and outdoor scenery. Deliver the aperture, each foreground occluder, receiver masks and reconstructed hidden surfaces. Check the empty room first.
2. Paint the outside in overscanned layers; review the lake and snow line through empty panes, then behind mullions, glass and curtains.
3. Register desk, shelf and bench with clear surfaces; then add storage interiors and door poses. Compare perspective at closed, half-open and open. Require alpha crops against black, ivory and saturated magenta.
4. Deliver removable textiles separately, complete enough chair wood beneath the shawl, and author proper dark/light keys plus close-up plates. Check each object absent, present, swapped and lit from each supported direction.
5. Register both pets, floral species and shelf contents after their sockets are approved. Review the composite beside the master at overview, mobile and intended close zoom. Reject halos, painted-in duplicates, false shadows and missing surfaces before adding more animation.
