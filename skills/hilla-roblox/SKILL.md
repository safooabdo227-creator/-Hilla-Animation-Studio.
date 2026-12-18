---
name: hilla-roblox
description: Direct and render original vertical Sudanese Arabic block-character comedy for the Hilla series using its Three.js cast, neighbourhood and studio lighting. Use for a new Hilla or في الحلة دي or Roblox-style short, scene revisions, timed Arabic captions, motion checks and Muse render handoffs. Works offline after the local render dependencies are available.
---

# Hilla director

Work as an animator and editor. Deliver a playable cut and the editable episode. Use the creator's current brief and recordings, and respect the requested runtime. When asked to render an existing project only, leave its story and timing untouched.

## Start

Set S to this skill folder. Use a fresh, writable episode path outside the skill. Keep the whole folder intact. Use Node 18+, Chrome or Chromium or Edge with WebGL 2, FFmpeg and ffprobe with libass, libx264 and AAC. The runtime includes its Three.js modules and Arabic font. The renderer binds a random local port. Set CHROME to an executable when discovery fails.

1. Read references/stage.md. Inspect assets/blank/story.js as a two-shot rehearsal. Run `node "$S/scripts/new.mjs" work/my-film` once for a new episode. If revising, work in a copy of the existing episode instead.
2. Write a fresh short script in the requested dialect. Begin with a puzzling visible action, set up a physical rule, repeat with variation and pay it off in the picture. Make the final joke legible with audio muted. Keep characters, original recordings and story-specific props separate between projects. When no VO exists, time a visual draft with Arabic captions and deliver a recording script. Identify silent or temporary audio clearly.
3. Lock the supplied sound and time the performance to that sound. Make a new folder-local 48 kHz stereo WAV. With N samples use ceil(N/1600) frames at 30 fps. Do not stretch the master. Mark each visible speaker separately from voice-over. For isolated dialogue see references/stage.md.
4. Replace the rehearsal in both episode.json and story.js. Write the scene code for this script. Use the existing neighbourhood and the actual rig constructors from assets/runtime/engine.js. Never approximate them with a flat drawing or newly assembled cubes. For a custom look instantiate person with a new wardrobe. Keep complex sets under separate layers. Show the action, the object it changes and a reaction from a distinct angle.
5. At every cut define an eye line, foreground clearance, a contact point and a change of information. Animate gaze before head, head before shoulders. Offset limbs and the reactions of different listeners. Keep the stance foot on the ground and use a wrist socket until release. Apply a stroke, a recoil and a settling pose to a hit. Keep hands close to their intended targets. Make captions readable without covering the payoff.
6. Run all checks below. If validation or a render fails, repair the inputs and retry. A successful export is only a technical check. Watch the movie at speed, listen to the actual mix and inspect contact frames before drawing a quality conclusion. For Muse carry the complete runtime, episode and notices. Verify any returned render on its own.

## Render

Run from a writable project directory with the desired episode path supplied as the argument.

```sh
node "$S/scripts/check.mjs" work/my-film
node "$S/scripts/render.mjs" work/my-film --samples --draft
node "$S/scripts/render.mjs" work/my-film --range 0 30 --draft
node "$S/scripts/render.mjs" work/my-film
```

Open the sampled PNGs at the printed cache path. The samples check first, middle and last frame per shot plus a repeat seek. Inspect the first visible face, grip, key prop, speaking mouth and cut edges. For the final cut, use the default 720 × 1280 or --hd for 1080 × 1920. Use --software for software WebGL. Keep the cache between retries. Deliver Hilla_720.mp4 or the requested version, Hilla.srt, the authored sources, necessary rights notices and a short note about unresolved issues. Exclude the frame cache. Never represent a local render as a run by another service.
