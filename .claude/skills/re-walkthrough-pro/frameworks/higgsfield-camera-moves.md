<higgsfield_camera_moves>

## Purpose

How to drive the Higgsfield MCP to turn a single still room photo into a cinematic clip that reads as "walking through" the house — using the proven Seedance prompt craft from the sibling skills `seedance-real-estate` (15-real-estate) and `seedance-cinematic` (01-cinematic) instead of hand-rolled prompts. A walkthrough is NOT one generation; it is one short image-to-video clip per room, each with a room-appropriate camera move, stitched later.

## The Hard Constraint (read first)

Higgsfield `generate_video` is **image-to-video**: it animates a camera/scene move on one still for a short clip (~5s). It does NOT reconstruct 3D space or walk a continuous path through a house. Therefore:

- Whole-house walkthrough = N per-room clips, stitched on our side (see `stitch-pipeline.md`).
- Never promise true 3D / Matterport. Sell it as a "cinematic walkthrough."

## Continuity Contract (read second — this is what makes it read as ONE walkthrough, not a slideshow)

Each room is still a separate generation, but every clip must behave as if it's one continuous camera that never stops moving forward through the house. Three rules, non-negotiable:

1. **Forward-only, by default.** The camera only ever moves *into* the space — walking toward a doorway, window, or focal point. Never pick a move that ends by retreating, orbiting back, or pulling away, except for the one or two "feature beat" rooms below. A tour that keeps moving forward never feels like it's resetting between cuts.
2. **One pace for the whole tour.** Pick a single target speed in words once per build — "slow, even, human walking pace, no acceleration or deceleration" — and repeat that exact phrase in every room's prompt. Mixing a fast push-in with a slow drift two clips later is what makes cuts feel like a slideshow even when each clip looks fine alone.
3. **Pick the move from the photo's geometry, not just the room-type table.** Before prompting, look at the actual photo: is there a doorway, hallway mouth, window, or other sightline the camera can walk toward? If yes, default to a straight walk-toward-it move (STEADICAM WALKTHROUGH / GIMBAL GLIDE forward) — this is the single most natural "person walking" motion and should be the default for most rooms. Only reach for ORBIT or PULLBACK REVEAL for a deliberate feature pause (max 1–2 per whole tour — e.g. the kitchen island, the primary bath) — bracket that pause with forward moves immediately before and after it so the tour still reads as moving on. Using the same generic move on every room regardless of what the photo actually shows is the #1 cause of the "robotic / templated" feel.

### Bridging the exterior into the house (the drone problem)

A hard cut from a high aerial shot straight into an eye-level interior photo is a jarring height jump — that's why the drone opener often doesn't "connect." Treat the exterior as two shots, not one, whenever two usable exterior photos exist:

1. **Aerial establishing** — DRONE AERIAL APPROACH, but prompt it to *descend* across the clip, ending low and close near the front door (not still hovering high in the last frame). The goal is for the final frame to already be near eye height.
2. **Ground-level front-door approach (the bridge)** — a second exterior photo (the common straight-on front-facade shot every listing has), pushed in toward the door at eye level, same walking pace as the rest of the tour. This is what actually sells "and now we're walking up to the house."

Only cut inside (entry/foyer) after that ground-level bridge shot. If only one exterior photo exists, still author the aerial move to end low/close rather than staying wide and high — it won't fully fix the jump, but it narrows it. Never skip straight from a high wide aerial frame to an interior frame.

**No real aerial photo in the listing (common on Zillow).** Many listings only have ground-level exterior photos. Don't just settle for two ground-level shots in that case — try generating a drone-style shot from the best ground-level facade photo anyway, with a move like "camera rises steadily and pulls back/upward, ascending to reveal a higher aerial-like view of the house and surrounding trees, continuous gentle crane-up movement." Image-to-video models can extrapolate a surprisingly convincing elevated view (roofline, driveway, yard) from a single ground photo when the move is slow and the prompt doesn't fight the source. Tell the user this is an experimental shot synthesized from a ground photo, not real drone footage, so they can judge it on its own merits.

**Direction matters — ascending/pulling-away reads as an ending, not an opening.** A shot that rises and pulls back from the house feels like leaving, so it belongs as the tour's **closing** shot (after the last room, cut back to the exterior for a final "beauty shot" of the whole property) — not the opener. For the opening, the drone shot needs to feel like *arriving*: descending from an aerial view down toward the front door. Don't generate a second clip for this — **reverse the ascending clip with ffmpeg** (`-vf reverse`) to get a free descending version; same footage, opposite direction, zero extra Higgsfield spend. Use the reversed (descending) clip to open the tour and the original (ascending) clip to close it. Bonus: since the ascending clip was generated from the same photo as the tour's first ground-level shot, the reversed clip's last frame nearly matches that shot's first frame — the crossfade between them reads nearly seamless. The closing cut (last room → ascending drone) is a deliberate location/scale jump (e.g. backyard pool → aerial of the front yard) and should be a **hard cut** (see `stitch-pipeline.md`), same as the opening's aerial-to-ground join — it's a stylistic closing flourish, not a continuity cut, and real estate reels do this routinely.

## Image-to-Video Adaptation (important)

`seedance-real-estate` and `seedance-cinematic` mostly author **text-to-video** prompts — they describe the entire scene. We feed a **real listing photo**, so the photo already carries the scene. Borrow only these layers from those skills, applied as a motion prompt ON the photo:

1. The **camera move** (from the RE Camera Movement Library).
2. The **lighting / time-of-day mood** (RE Lighting Guide) — only as a light grade, do not re-describe furniture/layout.
3. For cinematic style, the **film-look layer** from `seedance-cinematic` (color grade, atmosphere, depth).

Do NOT re-describe the room's contents in the prompt — that fights the input image and drifts content. Prompt the camera + light, trust the photo.

## How to Author Each Room's Prompt

For each room photo, build the motion prompt by consulting the sibling skills:

1. Pick the room's camera move from the mapping below (named moves from `seedance-real-estate` → Camera Movement Library).
2. Invoke the **`seedance-real-estate`** skill for that move's wording + the room's entry in Room-by-Room Showcase Strategy + a lighting cue from the Lighting & Time-of-Day Guide.
3. If build style = **cinematic**, also invoke **`seedance-cinematic`** and layer its color-grade / atmosphere language.
4. Compress the move to the ~5s clip length; keep ONE move per clip.

## Room → Camera Move Mapping (RE Camera Movement Library)

This table is the fallback when a photo's geometry is ambiguous — the geometry read (Continuity Contract, rule 3) comes first. Rows marked **(feature beat)** are the only ones allowed to break the forward-only rule, and only once or twice per tour.

| Room / shot | Named move (seedance-real-estate) | Note for image-to-video |
|-------------|-----------------------------------|--------------------------|
| Exterior / aerial establishing | DRONE AERIAL APPROACH, descending to end low/close | first shot; ends near eye height, not still airborne |
| Exterior / ground-level bridge | PUSH-IN toward front door, eye level | second shot, bridges aerial → interior; same pace as the rest |
| Entry / foyer | DOORWAY THRESHOLD REVEAL → STEADICAM WALKTHROUGH | continues the walk-up; "and now we're inside" |
| Hallway | STEADICAM WALKTHROUGH toward the far doorway/sightline | human walking pace, smooth, forward |
| Living / great room | STEADICAM WALKTHROUGH toward the far wall/window; ORBIT only **(feature beat)** if the room is the tour's single showpiece | default = walk toward it, not around it |
| Kitchen | GIMBAL GLIDE along the counter run toward the island/window; ORBIT on the island **(feature beat)**, not both | pick one, not both, to keep it a walk not a loop |
| Dining | GIMBAL GLIDE toward the table | warm, steady, forward |
| Primary bedroom | STEADICAM WALKTHROUGH toward the window/far wall | calm, spacious, forward |
| Primary bath / spa | DOORWAY THRESHOLD REVEAL → short forward push-in | bright, clean, still forward |
| Secondary bedroom | STEADICAM WALKTHROUGH, brief | keep it short, don't repeat the primary bedroom's exact move back-to-back |
| Guest bathroom | short forward push-in through the doorway | quick, don't linger, no orbit |
| Home office / library | forward PUSH-IN toward the desk/window | detail → context, still forward |
| Specialty (gym, cinema, wine) | PUSH-IN **(feature beat)**, PULLBACK/ORBIT only if nothing else in the tour already used a feature beat | the wow room gets the one non-forward move, not every room |
| Window / view feature | WINDOW APPROACH — forward push toward the glass | the emotional beat, still forward |
| Soaring ceiling / 2-story foyer | CEILING-TO-FLOOR VERTICAL TILT while still drifting forward | reveal height without stopping the walk |
| Outdoor / backyard / pool | forward GIMBAL GLIDE across the deck/pool edge | closing shot; keep it a walk, not a rising crane away |
| Detail (marble, fixtures, joinery) | short forward PUSH-IN + SUBTLE FOCUS SHIFT | craftsmanship, still forward |

## Reading the Photo Before Picking the Move

For every room photo, before writing the prompt: look at the image and ask "if I were walking into this photo, where would my feet take me?" — a hallway mouth, an open doorway on the far wall, a window, an island, a sightline down a room. That's the target of the move. If there's no clear walk-toward target (a tight bathroom, a shot facing a blank wall), that's one of the rare cases for a short push-in or a feature-beat move instead. This per-photo read is what varies the tour naturally — picking straight from the mapping table without looking at the photo is exactly what produces the "every room gets the same generic move" robotic feel.

## Prompting Rules

- **One move per clip, and it's forward unless it's a feature beat.** Compound moves warp geometry; backward/orbiting moves break the walking illusion.
- **Same pace, every room.** Carry the one speed phrase chosen for this build (e.g. "slow, even, human walking pace, no acceleration or deceleration, no camera shake") into every single prompt, verbatim. This matters more than any individual move choice for making cuts feel continuous.
- **Slow beats fast.** Real estate reads premium when calm; fast moves expose AI artifacts (melting furniture, bent doorways) and make pace-matching across clips harder.
- **Don't repeat the identical move back-to-back more than twice.** Even within the forward-only palette, vary STEADICAM / GLIDE / PUSH-IN so consecutive rooms don't feel copy-pasted.
- **Prompt the camera + light, not the scene.** The photo carries content.
- **Engine is independent of the prompt craft.** The camera-move + lighting + cinematic-grade layers are model-agnostic — they apply to whatever Higgsfield video model you pick (Seedance 2.0 default, Kling 3.0, or a future model). Optionally `models_explore(action:'recommend')` per shot.
- **Aspect ratio = master ratio.** Generate at 16:9 for the agent master (or 9:16 if that's the only output). Reframe later; never generate twice.

## Generation + Polling

1. `generate_video` (image-to-video) per room photo with its authored motion prompt → job id.
2. Dispatch all rooms, then poll `job_status` per id (don't block room N on N-1).
3. Download each clip to `scenes/room-NN-{type}.mp4`, NN = walkthrough position.

## Handling Bad Outputs

| Symptom | Fix |
|---------|-----|
| Furniture melts / warps | Regenerate with a gentler, shorter move (orbit → short push-in) |
| Doorway / window bends | Reduce move distance; prefer lateral glide over push-in for that room |
| Clip too short to feel cinematic | Accept it — stitched short clips still read as a tour; never force one long generation |
| One room keeps failing | Note it, skip after one retry; never block the property on one room |

## Anti-Patterns

| Anti-Pattern | Why It's Bad | Fix |
|-------------|-------------|-----|
| Re-describing the room in the prompt | Fights the input photo, drifts content | Prompt only the camera move + light |
| Copying the seedance skills' full text-to-video scene prompts | They assume no input image; bloats + drifts | Borrow camera-move + lighting layers only |
| Generating the whole house in one call | Higgsfield can't; incoherent output | One clip per room, stitch later |
| Fast / compound camera moves | Exposes AI artifacts, looks cheap | Single slow move per clip |
| Picking the move from the room-type table without looking at the photo | Same generic move every room = robotic, templated feel | Read the photo's sightline first (Continuity Contract rule 3) |
| Mixing paces across rooms (fast push here, slow drift there) | Cuts feel like a slideshow even when each clip is fine alone | Carry one speed phrase, verbatim, into every room's prompt |
| Ending a clip retreating/orbiting away right before the next forward clip | Breaks the "walking forward" illusion at the cut | Forward-only by default; feature beats (orbit/pullback) max 1–2 per tour, bracketed by forward moves |
| Cutting straight from a high aerial exterior to an eye-level interior | Jarring height jump, the drone opener doesn't "connect" | Descend the aerial to end low/close; add a ground-level front-door bridge shot before cutting inside |
| Duplicating the RE Camera Library into this skill | Two sources drift on every Seedance update | Invoke `seedance-real-estate` by name |

## Source

Camera-move grammar: `seedance-real-estate` (15-real-estate) Camera Movement Library + Room-by-Room Showcase Strategy + Lighting & Time-of-Day Guide. Film-look layer: `seedance-cinematic` (01-cinematic). Higgsfield MCP: `generate_video`, `models_explore`, `job_status`, `reframe`.

</higgsfield_camera_moves>
