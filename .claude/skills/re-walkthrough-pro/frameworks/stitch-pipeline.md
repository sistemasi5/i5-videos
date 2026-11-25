<stitch_pipeline>

## Purpose

How to assemble the per-room Higgsfield clips into one finished walkthrough, and how to produce the optional 9:16 social cut. Stitching happens on our side with ffmpeg — the skill owns the edit, not Claude eyeballing it and not Higgsfield.

## Walkthrough Order

Concatenate in natural tour order, NOT the order Zillow returned photos:

```
exterior-aerial (descending) → exterior-ground-bridge → entry/foyer → living → dining → kitchen → bedrooms → bathrooms → outdoor/backyard → exterior-aerial (ascending, closing)
```

The two opening exterior shots (aerial descending + ground-level bridge — see `higgsfield-camera-moves.md`) always come before entry, in that order, whenever a ground-level front photo exists. If a synthesized drone shot was generated (ascending, since that's the natural direction to prompt), reverse it with ffmpeg for the opening and reuse the original ascending version as the tour's **closing** shot, after the last room — do not place the ascending version at the start. The `scenes/` files are already named `room-NN-{type}.mp4` with NN encoding this order, so a sorted concat is correct.

## Normalize Before Concat

Higgsfield clips can differ in fps, resolution, or codec. Concatenating mismatched clips causes stutter or failure. Normalize each clip to the same fps + resolution + codec first, then concat.

```bash
# 1. Normalize every scene to 1080p, 30fps, h264 (master = 16:9)
for f in scenes/room-*.mp4; do
  ffmpeg -y -i "$f" -vf "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30" \
    -c:v libx264 -pix_fmt yuv420p -an "norm-$(basename "$f")"
done

# 2. Concat in sorted (walkthrough) order
ls norm-room-*.mp4 | sort | sed "s/^/file '/;s/$/'/" > concat.txt
ffmpeg -y -f concat -safe 0 -i concat.txt -c:v libx264 -pix_fmt yuv420p -an final/walkthrough-16x9.mp4
```

Silent master by design (v1): `-an` drops audio. Add music/VO in your editor later.

## Cut Style: Motion-Matched, Not Flat Hard Cuts

This is the default now, not an opt-in: since every clip is authored to keep moving forward at the same pace (Continuity Contract in `higgsfield-camera-moves.md`), a flat hard cut still reads as a visible seam even when the motion matches, because the eye catches the instantaneous frame swap. Use a very short crossfade — **4–6 frames, ~0.15–0.2s** — at every join instead. It's short enough to stay brisk (not a dissolve-y "screensaver" transition) but long enough to blend the motion vectors from one clip into the next so the cut hides inside the movement rather than interrupting it.

```bash
# Example: xfade between two normalized 30fps clips, 0.18s transition
ffmpeg -y -i norm-room-01.mp4 -i norm-room-02.mp4 -filter_complex \
  "[0:v][1:v]xfade=transition=fade:duration=0.18:offset=<room01_duration-0.18>" \
  -c:v libx264 -pix_fmt yuv420p joined-01-02.mp4
```

Chain this pairwise through the ordered scene list (each `xfade` needs the running offset = cumulative duration so far minus the overlap). Fall back to a flat hard cut only when a clip is too short for even a 0.18s overlap, or when `xfade` isn't available — a hard cut is still far better than a bad transition, just not the first choice anymore.

**Computing the chained offsets (easy to get wrong — this has silently truncated output before).** For N clips joined by N-1 crossfades of `overlap` seconds, track a running `cum` = the output duration *so far* after each join, starting at `cum = duration(clip0)`. For each next clip i: `offset_i = cum - overlap` (this is the xfade call joining the current running stream to clip i), then update `cum = cum + duration(clip_i) - overlap` before moving to clip i+1. Recompute `cum` fresh at every step — don't reuse a previous offset as the next one's base, and don't add a clip's full duration without subtracting the overlap when advancing `cum`. An offset that ends up **greater than or equal to** the running stream's actual duration at that point (e.g. from reusing `cum` before subtracting `overlap`, or carrying an arithmetic slip forward) doesn't error — `xfade` just silently drops frames and the final output comes out far shorter than expected (a 58s tour rendering as 20s, with no error message). Always verify: after building the full master, `ffprobe` its duration and compare against `sum(durations) - (N-1)*overlap`; if they don't match, the offsets are wrong, not the source clips.

**Before stitching, do a continuity check** on the ordered clip list: does any clip end moving backward/away right before the next one starts moving forward? Does the pace (fast vs. slow) jump noticeably between adjacent clips? Either breaks the "one continuous walk" illusion no matter how good the transition is — flag that pair and regenerate the offending clip with a matched pace/direction (per the Continuity Contract) before stitching, rather than trying to paper over it with a longer crossfade.

**Exception: any join between an aerial/drone shot and a ground-level shot where the scale/framing differs a lot.** This can happen at the open (if the descending drone clip doesn't end close to the ground shot's own framing) or, routinely, at the close (last room → ascending drone pull-away, a deliberate location/scale jump). That join should be a **hard cut**, not the usual ~0.18s crossfade — the two frames differ too much in scale and framing for a short dissolve to read as motion continuity; it instead shows as a visible double-exposure "ghost" of both compositions overlapping. Use `concat` (not `xfade`) for that one join only; keep the 0.18s crossfade for every other (room-to-room) join in the tour, including the open when the descending drone's last frame closely matches the next shot's first frame (e.g. both generated from the same source photo — then the crossfade reads nearly seamless, so test before assuming it needs a hard cut). In ffmpeg, `concat` resets the output timebase, so re-apply `fps=30,settb=1/15360` (or whatever timebase the rest of the chain uses) on the concatenated output before feeding it into the next `xfade`, or the filter graph will error with a timebase mismatch.

## 9:16 Social Cut

If the user requested a 9:16 cut, produce it FROM the finished clips, not by regenerating:

- **Preferred:** Higgsfield `reframe` on the master (content-aware — keeps the subject framed).
- **Fallback (ffmpeg center-crop + scale):**

```bash
ffmpeg -y -i final/walkthrough-16x9.mp4 \
  -vf "scale=-1:1920,crop=1080:1920" -c:v libx264 -pix_fmt yuv420p -an final/walkthrough-9x16.mp4
```

Center-crop loses edges; `reframe` is better for rooms where the focal point isn't centered.

## Verify Output

After producing each final file:
- File exists and is non-zero.
- Duration ≈ sum of scene durations (catches a silently dropped clip).
- Plays start-to-finish (a quick `ffprobe` for duration + stream count is enough; no need to watch).

```bash
ffprobe -v error -show_entries format=duration -of default=nk=1:nw=1 final/walkthrough-16x9.mp4
```

## Anti-Patterns

| Anti-Pattern | Why It's Bad | Fix |
|-------------|-------------|-----|
| Concat without normalizing | Stutter, A/V desync, or ffmpeg errors on mismatched clips | Normalize fps/res/codec first |
| Regenerating rooms at 9:16 for the social cut | Double Higgsfield spend | Reframe the finished master |
| Long fancy transitions | Drags the tour, looks like a screensaver | Short motion-matched crossfade (~0.15–0.2s), not a dissolve |
| Flat hard cut between two forward-moving clips | Still reads as a visible seam even when motion matches | Default to the short crossfade; hard cut only as a fallback |
| Stitching without checking adjacent clips for direction/pace clashes | A reversing or suddenly-faster clip breaks the "one walk" illusion no transition can fix | Run the continuity check before stitching; regenerate the offending clip |
| Crossfading an aerial/drone shot into a ground-level shot | The scale/framing gap is too large — reads as a ghosted double exposure, not a cut | Hard cut (`concat`) for that one join; keep crossfade everywhere else |
| Trusting the concat blindly | A dropped clip yields a short video nobody notices | Check duration ≈ sum of scenes |
| Baking in music in v1 | Locks the edit, licensing headaches | Ship silent master; sound added downstream |

## Source

ffmpeg (concat demuxer, scale/pad/crop, xfade) + Higgsfield `reframe`. Commands are reference patterns — adjust resolution/fps to the chosen master ratio.

</stitch_pipeline>
