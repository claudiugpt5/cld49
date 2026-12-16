# Whiteout • Development handover · Alpha 1.4

Continue my existing game **Whiteout** from **Alpha 1.4 — On Foot**. Treat this as project context. Follow my latest request for what to work on. If I only ask for a review or plan, leave the game unchanged. Keep updates short and use the files as the source of truth.

## Start here

Work in the directory containing this file. For a Git clone use Node 24, `npm ci`, `npm test`, `npm run verify` and `npm start`. The current Cloud source directory is `/workspace/whiteout`. For archive recovery, use `Whiteout-1.4-project.zip`. Extract the archive into an empty directory and work in its `whiteout/` folder. If the workspace has newer edits, keep them. Read only the modules relevant to the task. Avoid loading the generated HTML into chat.

The player wants a first-person 3D winter survival simulator with enough depth for long sessions. Prioritize landscape phones, believable movement, atmosphere, and details the player can see or hear. Keep the HUD quiet. Put decisions in the pack, journal, or a contextual interaction. Show changes in the world through animation, sound, light, tracks and weather. Preserve the existing art direction, touch controls, game progress and working features. Keep the current build playable while developing.

## What already works

- **Pine Pass** has a heated cabin, cooking, sleep, food, hydration, warmth, wetness, fatigue, health, storms, a day/night cycle and a twelve-day seasonal cycle. Gather, fish, craft, place camps, grow food, manage power and build on the cabin grounds.
- **Expeditions** include a repairable snowmobile, fuel and equipment wear, outpost supplies, three radio relays, daily trades, fragile lake ice and the northern survey. Align instruments at three stations and log separate nights to complete a traverse.
- **Wildlife and rescue** include five deer herds, a photo album, a patrolling wolf and Mica the sled dog. Rescue Mica near Mirror Lake, search for six caches and unlock rotating hiker calls after two caches. Existing calls already involve finding a hiker, making a fire and providing supplies.
- **Lantern Coast** starts at Map → Chart → Pine lift → Guide. Ride the gondola, pilot the skiff in either camera view, visit four islands, recover three prisms and align the lighthouse. The keeper offers rest, meals and crab trades. Set crab pots, cook chowder and repair the North Sound mast to unlock drifting cargo recovery with the lit beacon.
- **0.6.1 fixed animal jitter.** Deer commit to destinations and pause to graze. Wolf turns are bounded and leg motion follows distance traveled. Mica eases into turns and stops. Preserve these behaviors across low and high frame rates. Motion bugs need time-based checks.

## Where to work

Plain ES modules, Three.js 0.180.0, WebGL 2 and synthesized Web Audio. Terrain, models, materials and animation are generated in code. The left thumb walks or sprints. Drag on the right to look. Tap the hand to interact. Desktop uses WASD, Shift, drag, E and B.

| Area | Files |
| --- | --- |
| Input, camera, update loop and interactions | `game.js` — `tick`, `free`, `closest`, `use`, `run`, `book` |
| Inventory, time, needs, weather and saves | `survival.mjs`, `survival.test.mjs` |
| Pack, charts, journal and HUD | `journal.js`, `sites.js`, `field.css`, `index.html` |
| World, terrain, routes, seasons and surveys | `world.js`, `terrain.mjs`, `wilderness.js`, `valley.mjs`, `north.mjs`, `alpine.js` |
| Base, animals, rescues and audio | `homestead.mjs`, `cabin.js`, `wildlife.mjs`, `animation.js`, `mica.js`, `rescue.mjs`, `hiker.js`, `sound.js` |
| Coast simulation and visuals | `coast.mjs`, `maritime.js` |

Animation uses seconds. Survival uses game minutes via `advance()`. Menus pause real-time play but work and sleep can advance hours. Handle both paths. Save schema 6 accepts versions 2–6. Preserve `whiteout2.auto` and `whiteout2.manual` in localStorage. Merge nested defaults for older saves. Switching browsers or origins can hide progress. A project ZIP contains no player saves.

## On Foot in 1.4

- skin.mjs builds weighted meshes. human.mjs shares the 31-bone rig across hiker.js and visitor.js. outfit.mjs follows the camera with a lower-body rig and samples the floor beneath each boot. Check downwards views on stairs and slopes, during sidesteps, and in deep snow. Vehicles and story cameras hide the player body.
- gloves.mjs provides finger joints and handle attachments. gestures.js drives grip and release. supplies.mjs moves the displayed object between the world and the hands. game.js commits a successful pickup or placement exactly once. Never replay a transaction when a gesture ends or is cancelled. rig.test.mjs covers these visual systems. No save schema change.
- The human, glove and gear models are built from local code. The existing animal animation credits still apply. Some supplies use the same parcel model. Test actual frame pacing, hand occlusion and touch controls on a phone.

## In Motion in 1.3

- motion.mjs handles the action clock and blends three retargeted clips from the Khronos Fox asset. Keep the credits in Options and CREDITS.md. extract-motion.mjs regenerates gaits.mjs from the linked GLB. The game has no new runtime network dependency.
- gestures.js positions palms and props in camera space. world.js creates the gloves and adjusts their projection beside open menus. game.js dispatches interactions. Commands change inventory and run their time costs once. Only posePlayer and drawing advance during paused gestures. Do not tick survival from this branch.
- The fishing rig lives in animation.js. Door leaves and the shovel are in structures.js. Mica, wolf and fox share the clip sampler but own separate sample buffers. Maintain the existing non-graphic hunting sequence.
- Tested projection and gesture timing with a simulated renderer. The managed browser relay failed to start, so actual WebGL output and frame pacing on phones remain to be checked.

## Thin Ice in 1.2

- interface.mjs owns section names, shortcut keys, small SVG icons, item filters and target ranking. game.js collects available interactions, runs touch and keyboard commands and tracks the open menu path. journal.js draws the six sections. Keep the pack focused on items.
- expedition.mjs handles layers, exposure, injuries and fishing balance. Keep sprains in north.mjs iceStep and run exposureStep during advance for sleeping and working too. Schema 6 upgrades add trek and settings.contrast. No existing save keys changed.
- The managed preview relay did not start. Browser rendering and touch ergonomics remain unverified. Simulated inputs cover navigation and nearby action selection. Repeat on a landscape phone when possible.

## A Lean Winter in 1.1

The player wants deeper wilderness survival mechanics. The first addition is an optional non-graphic hunt with a study alternative. The two habitats reuse existing wildlife. Other species keep their original interactions. No new settlement or residents were added.

- hunt.mjs owns the hunting state, observation, recovery timers, field bundles, cold storage, hide curing and smokehouse output. game.js owns targeting and inputs. fauna.js renders satchels, hanging hides and the icebox. wolf awareness is in wildlife.mjs. journal.js presents the choices, controls and time estimates.
- s.hunt is additive to schema 6. The current count of raw game in the pack must always equal s.hunt.pack.length. Use the per-portion operations for storage and cooking so generic item transfers cannot reset freshness. tickProvisions runs in advance during work, sleep and travel. Focus uses real seconds and resets on reload.
- The room planner, both story endings, old inventory and optional difficulty remain available. Check the README for how the hunt works. Managed browser preview was unavailable in this environment. Verify rendering and touch controls on a device.

## Build Your Home in 1.0

- The floor plan in Build uses 22 two-metre tiles north of the cabin, with independent floors, roofs, furnishing, rugs and lights. Edges share a single key. D4 connects to the north side of the completed story wing. Read README for the full loop.
- rooms.mjs owns geometry queries, the plan, quote and commit logic, access validation, doors and heating. The save schema remains additive at version 6. Upgrade initializes works.plan for existing saves. Plan edits replace the plan. Door toggles and stove refills update it in place, so invalidate the cached air volume in game.js for both.
- plan.js renders the interactive diagram. journal.js hosts the editor and furniture menus. game.js dispatches edits, interactions, movement, guidance and time. structures.js batches static meshes, renders transparent windows and animates doors and stoves. world.js grades ground beneath foundations, excludes indoor precipitation and shifts the nearby woodpile when A1 is built.
- Verify both west room endings with and without D4, interior door heat sharing, correct board refunds, the north door route, legacy saves and the portable save round trip. Rendering, phone usability and installation of this build still need real device checks.

## A Living World in 0.9

- Open Journal → Field notes to track five new species and check storm closures. See README for play instructions. The nine story chapters and both endings remain playable. The optional wildlife journal unlocks a note from June.
- The additive version 6 save carries winter weather, tracks, animal poses, sightings and storm jobs. Validate in winter.mjs and upgrade older saves in survival.mjs. The primary browser slot remains whiteout2.auto. The optional whiteout2.shelter recovery copy is separate from the manual and chapter slots.
- winter.mjs integrates conditions through advance, including work and sleep. stepAnimal runs in seconds near the player. fauna.js owns the new animated models and line of sight. snowfield.js draws up to 520 saved marks in one batch, roof snow and storm debris. Track yaw is measured from positive Z. Check signText, track placement and the mirrored atlas together. world.js applies powder near home and the original shovel grid. north.mjs supplies one ice radius multiplier to the rendering and collision systems.
- Retain the same hosted origin and manifest ID for installed games. The hosted release uses publish.mjs and verify-offline.mjs. Keep the 0.8 standalone game for comparison. Browser installation, WebGL drawing and phone performance of 0.9 still need device checks.

## The Light We Leave in 0.8

The owner-only Site for this game has project ID `appgprj_6b219f7b4fe081919f3086fdbfd52012`. Its working deployment checkout is /workspace/sites/whiteout. Edit the game in /workspace/whiteout first. Keep using the same Site and audience for releases to preserve the browser origin. The downloadable archive contains the editable game and can reproduce the hosting files. No credentials or user save data are part of it.

The title screen offers Story, Free roam, Install and Import. See README.md for progression and controls. Save schema 6 has additive story and works records. Portable files must pass validation. Chapter completion saves an extra local recovery point at whiteout2.chapter. Never merge player inventory with new-game stock.

- story.mjs contains the nine goals, dialogue, choices, rewards and repeatable letters. cinema.js uses a separate Three.js camera and never moves the player. Keep story time separate from advance(). visitor.js animates the traveler. The kettle cue and original music live in sound.js.
- carpentry.mjs owns grid alignment, material accounting, collisions, the west room, snow and wind protection. structures.js batches the geometry and handles tool animations. world.js controls the removable section of the cabin wall and applies snow displacement. Update the collision opening in game.js together with the model.
- install.js handles browser installation. publish.mjs produces a self-contained HTML download and the versioned static modules referenced by the hosted page. service-worker.js precaches the versioned assets. Use a fresh output directory for releases and preserve the original standalone builds.
- Local tests cover both choices, the final rescue, construction, snow and legacy saves. A Node integration check with simulated input and a stub renderer exercised the chapter controls and continued play. Physical devices, real WebGL rendering of this release and browser installation are unverified.

## Visual update in 0.7.1

The save format, simulation and interactions are unchanged. Keep using the existing preview origin to retain localStorage. The 0.7 and 0.6.1 standalone games are preserved alongside this version.

- `optics.js` owns the camera render path, including the skiff and photography. Balanced and High render to a depth texture with dynamic shadows, contact shading, bloom, sunbeams and color grading. Floating-point color falls back to 8-bit when unsupported. Battery saver skips the offscreen passes, shadows and nearby modeled pines.
- `atmosphere.js` shares sunlight, weather and surface noise with `world.js`, `maritime.js` and `materials.js`. `forest-detail.js` adds nearby branches over the existing collision map. Its random stream is independent of terrain and loot. Distant tree cutouts double as shadow casters.
- Check time-of-day transitions, active storms, campfires, the marked ice patches, Mica and the coast on all graphics profiles. Change quality during play and resize the viewport to check buffer disposal. If updating Three.js, test shader compilation in a real WebGL 2 context. The materials use hooks into Three.js shader chunks.
- The standalone build was checked in Chromium with software WebGL. Physical phone frame times, memory use and battery draw still need measurement.

## Storm Watch in 0.7

The western rescue is now playable. See README.md for unlock requirements, controls, route, choices and cooldowns. Ordinary assignments keep their original rotation. `rescue.mjs` owns the forecast window, staged clues, escort simulation, warmth, outcomes and radio state. `survival.mjs` advances the simulation even during timed work and shelter waits. `hiker.js`, `trail.js` and `mica.js` handle poses, instanced impressions, cloth markers and Mica’s targets. `journal.js` and `game.js` handle interactions. Six search locations are spaced between forage nodes. Check them against the forage map before moving any.

`portable.mjs` reads and validates the export envelope. Import writes only the manual slot after confirmation. Loading it replaces autosave. No player saves are bundled. The optional `Storm-Watch-starter.json` is a synthetic checkpoint for testing. Use a fresh browser profile for destructive tests.

Potential follow-ups include physical device profiling, more varied outpost interiors and additional rescue routes. Keep the current scope unless the player requests more.

## Build and verification

Run from the project directory with modern Node and Python 3. The ZIP includes the browser modules and license needed from Three.js. Use `npm ci` only if a full dependency install is needed. All 126 tests passed under Node 24, including 34 original tests, 12 Storm Watch tests, 10 story and building tests, 14 winter tests, 12 modular building tests, 13 hunting tests, 13 expedition and interface tests, 9 animation tests and 9 character and interaction tests.

```sh
node survival.test.mjs
node storm.test.mjs
node light.test.mjs
node winter.test.mjs
node rooms.test.mjs
node hunt.test.mjs
node expedition.test.mjs
node motion.test.mjs
node rig.test.mjs
mkdir -p ../shared/downloads
node standalone.mjs ../shared/downloads/Whiteout-1.4.html
```

For local source testing, serve the project on a free port, for example `python3 -m http.server 3001 --bind 127.0.0.1`. Test the packaged HTML too. Use landscape touch emulation around 844 × 390, verify movement, interactions, menu scrolling, saves, reload and console errors. Exercise new mechanics from start to finish and check an old save. Device performance and opening downloaded HTML directly on Android remain unverified.

Run `python3 preview.py` to serve the bundled game on port 3000. The root serves `../shared/downloads/Whiteout-1.4.html`. Use an explicit output filename when rebuilding so the served copy stays current. The archive retains the 0.6.1 standalone game. For a new release, update the title, bundler output and preview routes together. Verify the served body and downloads before sharing the link.
