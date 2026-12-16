# Whiteout • Alpha 1.4 — On Foot

A single-player winter survival game for landscape mobile browsers with WebGL 2. The project ZIP includes the required Three.js browser modules. For a Git clone, install them with `npm ci` first. Run `python3 preview.py` for the packaged game or `python3 -m http.server 3001 --bind 127.0.0.1` for the editable source. The app imports the local Three.js distribution from node_modules. No external runtime assets are needed.

Run `node --test --test-isolation=none *.test.mjs` with Node 24 to test the simulation, save upgrade, crafting, growing, radio progression, route heights, construction, energy, companion progress and field rescues.

## Develop from a clone

Use Node 24, npm and Python 3. Run these commands from the directory with package.json.

```sh
npm ci
npm test
npm run verify
npm start
```

Open http://127.0.0.1:3000 in a WebGL 2 browser. The development server serves editable modules. The verification command builds the installable game in `dist/`, writes a single-file HTML game there and tests the offline cache. Serve `dist/` as the web root to test installation on localhost. See [HANDOVER.md](HANDOVER.md) for the module guide and save compatibility notes.

## On Foot

Look down while you walk to see your boots follow the ground. Try sidestepping, then sprint. In deep snow, equipped snowshoes appear on your boots while they still have durability. Face the cabin workbench and place a tin from the pack, then take it back. Watch the hands release it and close around it again.

The hiker now shifts weight and stands up for the escort. Watch the visitor wave with one arm while the lantern swings from the other. The character models and articulated leather gloves are original to Whiteout.

## In Motion

Try drinking water in the pack, stirring a meal at the hearth and cutting boards under Build → Carpentry. Actions play beside the menu when there is space. The menu still pauses survival. A new action interrupts the previous gesture without repeating its cost. On small screens or in the full-screen planner, close the panel to see a pending action.

The rod bends during a cast and the reel turns on a catch. Shoveling now has separate push, lift and dump movements. Steady camera disables the added turn sway. Some actions share a gesture or a prop. The fox, Mica and wolf use adapted Survey, Walk and Run animations. See [animation credits](CREDITS.md) for the source, license and conversion details.

## Thin Ice

Use the top right shortcuts to open Pack (B), Field (F), Build (C), Map (M) and Journal (J). Tap the bars below the clock for Vitals (V). Open any section to reach Options. Choose HUD background to increase contrast. Back returns to the previous page. The × closes everything. Escape goes back or opens Options.

The hand button (E) favors nearby objects in view. If several actions are available, use the arrows beside it (Q) to switch. In the cabin, open the cupboard for storage and the workbench for crafting.

Open **Field → Clothing** inside to sew a hood from one cured hide or gaiters from one canvas. Layers lose insulation as they wear. Repair each with one canvas. Peak gusts bring heavier fog and wind chill. When warmth drops below 42% and the temperature you feel is −15°C or colder, exposure builds outdoors. Seek cover before the meter fills. Recover from frostbite over three hours at 5°C or warmer. Falling through weak ice sprains your ankle. Rest for 90 minutes or recover more slowly while walking. Use Vitals to spend a poultice or first aid on recovery.

At Mirror Lake you can spend a berry to cast in 10 minutes with a longer bite window. The next catch is available after 40 minutes. A plain cast takes 15 minutes with a one-hour cooldown.

## A Lean Winter

Open **Field → Hunting** on foot in Pine Pass. Choose Track by the hare or elk. Walking slows near the habitat and the camera lowers unless Steady camera is enabled. Follow the tracks, stop and watch the animal within the indicated range. The bar fills faster by fresh prints. Sprinting can scatter wildlife. Tap Hunt, then choose to finish or record a sighting and leave. The encounter is abstract and non-graphic. Both choices count toward the field journal. The hare returns after a day and the elk after a day and a half.

Follow the orange flag to your field bundle. Take only what you can carry. Each portion or hide costs time outdoors. Raw game attracts the wolf near its patrol area. Cold slows food spoilage. Check the estimated time left in Hunting, especially before sleeping. Oldest portions are used first.

- Roast game or make broth with water and pine tips at the hearth or a trail fire. Dry game for travel at the hearth. A smokehouse converts two raw portions and one log into three dried portions in three hours.
- Open **Hunting → Winter stores → Manage** near home. Build a 12-portion icebox with four boards. The icebox appears on the porch. Chilling slows decay and preserves the remaining freshness.
- Hang up to four hides. Keep the main cabin at 5°C or warmer for six hours to cure them. Each pair makes fur mitts for extra warmth or a lined satchel to halve scent.
- Enable **Lean Winter** in Hunting for twice the base hunger rate and about 25% more thirst. It is optional and can be changed mid-journey. Standard difficulty remains the default.

## Build Your Home

Open **Build → Floor plan** within 24 m of home, on foot. Each square in the north lot measures two metres on each side. The original cabin and the story’s west room have their own footprints. You can build on 22 squares for up to 88 square metres of new floor space.

- **First room.** Saw two logs into eight boards. Select D4 and tap Build starter room. One tap fits a floor, window, door, roof, pendant and rug. The work takes 18 minutes. Scroll down to Guide to D4. Walk around the west side of the cabin and face the door from the north. Tap Open door, step inside and turn around to close it. The finished west room connects to D4 automatically.
- **Design a room.** Select an empty plot and lay a floor. Pick a compass direction for a wall, window, arch or door. A bare shared edge joins adjacent floors. Either side can edit a shared wall. A roof covers one square. Choose snow or copper for each section. All indoor spaces need a way out.
- **Furnish.** Choose the side where the furniture will stand. Each tile holds one piece plus a rug and a pendant. Retap a piece after choosing another side to move it. Use a bunk to sleep, the trunk to access the cupboard, the shelf to read your field notes or the desk to open the story journal. An armchair offers a short rest.
- **Heat.** Stand on the stove tile with a log in your pack. Add a log for three hours of heat. Close exterior doors, cover every tile and open internal doors to share heat. D4 can also share the main cabin’s heating after the west room is complete. Watch the weather when using Gather since that work takes place outside.
- **Remodel.** A change credits the previous boards. Manage → Reclaim removes a floor and returns its boards and fittings. Shared walls remain until their last floor is removed. Pick up loose items, step off the tile and let any stove burn out first. The original yard and snow tools remain under Carpentry.

## A Living World

Open **Journal → Field notes** and choose **Guide** beside the red fox. The compass leads to the meadow, where the fox roams. Follow tracks on foot and keep the animal near the center of the screen within 36 m. Tap **Study** to log the sighting. The closest observation counts. Try the lake bank for the owl and the logging trail for the hare. Complete all five entries for a page from June, 12 boards and three rations. The deer photo album is a separate collection.

Storms cover tracks, load the cabin roof and fill in hollows. Thaws erode snowbanks. Watch the dark ice patches on Mirror Lake. During storms, check the field journal for a road report and a bearing. Detour, wait for the road to reopen, or dismount and approach the obstruction. A fallen tree takes 18 minutes and yields three logs. A snow slide takes 28 minutes with a crafted shovel and yields two rations. Both jobs expose you to the weather. Supplies go straight to cabin storage.

Use **Options → Files** to export or restore the recovery copy. When storage permits, the game refreshes it every two game hours while alive. If the autosave fails to load, the game tries the recovery copy, chapter save and manual checkpoint in order. **Steady camera** disables walking bob and holds story shots still. **Take what fits** collects supplies up to your carrying limit.

## The Light We Leave

Robin comes home to clear out June’s cabin. There is a cassette on the workbench, a broken lead and a name missing from the winter roll call. Light the stove to hear the next part of the recording.

Choose **Begin story** to start. Tap the chapter under the clock or open **Journal → Story**. Guide sets the bearing for the next task. Some chapters require opening your backpack at a specific place. When the chapter prompt turns gold, get off your vehicle and tap Play. Nine scenes use moving cameras, subtitles and an original musical motif. Next advances a shot. Pause holds a line. Skip keeps decisions available. The final kitchen song can be tapped or played automatically. Story progress saves at chapter boundaries. Replays use current world conditions and never pay twice.

After the final broadcast, the choice you made changes the furnishings and daily supplies. Visit the west room each new day and check the guest book or radio log. Survival, ordinary rescue calls, Storm Watch, trade, the northern survey, photography, cargo and building stay available. After the ending you can accept a rescue on collapse. It takes three hours and returns the boat to Lantern Quay. Free roam on the title screen hides prompts. You can pick up the story in the pack at any time.

## Carpentry and snow

- Near home, choose **Build → Carpentry**. Saw a split log into four boards. If the stacks are empty, gather deadwood or use the wood shed. Time spent working counts toward warmth and thirst.
- Build the west room in stages. Lay the floor, choose three pine or window walls, then fit the roof. The 4 × 4 m room costs 14 boards. Walk through the new opening beside the bed. The roof connects the room to cabin heat. You can refit the wall finishes for free. Add a desk or spare bed.
- Place up to 160 yard pieces. Walk and look to line up the translucent preview, then rotate and build. Press R to rotate and E to place on desktop. Move to the next grid edge and repeat. Reclaim nearby sections in Manage to get the boards back. Approach a gate to open or close it.
- Craft a shovel for two boards. Equip it in Carpentry. Scoop up to six loads, then switch to Dump. Shovel paths to move faster. Pile four or five loads on one spot, then stand east of the bank to get out of the wind. The tool works within 24 m of home, on clear snow away from the lake and buildings.

## Installation and saves

Use **Install game** in the hosted edition. In Safari on iPhone, use Share and Add to Home Screen. In Chrome or Edge, use Install app if available. Launch the installed copy online, confirm **Offline copy ready** in Options and check it in airplane mode. A private Site may ask you to sign in again. The standalone HTML includes all game modules.

Each browser, origin and standalone installation can have its own saves. On the old address, export each slot in Options → Files before switching if available. At the new address, Import save writes to the manual slot only after confirmation. Use Options → Load to make it active. Changing the address does not transfer localStorage automatically.

To build a fresh installable directory use `node publish.mjs /tmp/whiteout-web` from whiteout/. Serve those static files at the root of an HTTPS origin or localhost. Verify the service worker from that output directory with `node --experimental-vm-modules /path/to/whiteout/verify-offline.mjs`.

## Graphics in Alpha 0.7.1

Open **Pack → Options → Graphics → Change** to cycle between three settings. Balanced is the default. It adds moving shadows, close-up pine branches, bloom and sunlight through the trees. High increases the shadow resolution and the range of the detailed trees. Try Battery saver if movement feels sluggish. It keeps the new skies, textures, animated water and character poses with simpler trees and lighting.

For a quick comparison, watch the cabin at sunset, step inside by the hearth, then return after dark to see the moon and aurora. On Mirror Lake the dark cracked areas still mark thin ice.

## Starting a journey

Walk with your left thumb. Push farther to sprint. Drag on the right to look and tap the hand to interact. Desktop controls use WASD, Shift, drag, E and B. Tap the bars below the clock for vitals or open a section with the upper-right shortcuts. Opening a menu pauses the world. Activities with a time cost still advance weather, heat, cooking, plant growth and your physical condition.

Gather wood and choose Field → Gather snow outdoors. The cabinet and workbench on the right inside the cabin share storage. Feed the hearth, boil the snow, tend the pot or let it cook while exploring, then collect your water. Sleep in the bed to the left. Four loads of wood last 12 hours. A day takes 30 minutes at normal frame rates.

## Storm Watch

- Rescue Mica and find two caches. On foot in Pine Pass, go to **Journal → Storm Watch**. Mica needs at least 20% energy. Ordinary calls and Storm Watch use the same radio. The call window starts three hours before the storm and closes an hour before the storm ends.
- Accept the assignment. Follow Mica to two pieces of orange cloth between Fog Point and Elk Lookout. Inspect each one with the hand button. Footprints fade in the wind. The cloth stays visible and the radio can restart tracking. After the second marker, listen for a whistle and look for Nell’s orange coat.
- **Escort** Nell to the porch at Elk Lookout. Walking slows to her pace while she is nearby. If you sprint beyond 12 m she stops. Return to her on foot. Use the radio to set a bearing to her if separated.
- **Shelter** beside a fire instead. Bring logs and one serving of beans, trail ration, smoked trout, stew or chowder. In the rescue panel, build a fire or use a nearby camp. Wait in steps of up to an hour. Feed the fire as needed until the storm eases, with at least 20 minutes of care. You can switch between escort and shelter.
- Wind chill drains Nell’s warmth. Rangers take over if she gets too cold or the deadline passes. Check the radio again after three hours. A successful rescue supplies the cabin cupboard with a fuel can, scrap and wire. The next call opens after six hours for escort or twelve for pickup.
- The optional starter file in the release puts you just beyond Fog Point with Mica, a packed bag and the radio unlocked.

## The Lantern Coast

Open Map → Chart → Pine lift → Guide. Follow the marked path east of home. Board the car, cross the gorge and follow the lamps to Lantern Quay. Sleep or eat at the keeper’s cottage before going out into a storm.

Use Sail at the seaward end of the pier. Push forward for power and sideways to steer, pull back to reverse. Open the pack to change views or choose a destination. Dock within 12 metres of a landing. Walk up each pier to find the orange case. Whaleback, Salt House and Bell Rock hold three prisms. Use their inscriptions to set the lighthouse rings.

- Set a crab pot at any island pier. Return in two game hours with 0.64 kg of free space. Cook one crab with water over a field fire or exchange three crabs once daily at the cottage.
- Repair the North Sound mast and light the beacon to receive reports of floating cargo. Release the throttle within nine metres, haul the crate aboard at 2 m/s or less and return to the quay. Select Unload to send supplies home. The next report arrives an hour later.
- Package with `node standalone.mjs` to make a single offline HTML file. The preview server uses the copy built with `node standalone.mjs /workspace/shared/downloads/Whiteout-1.4.html`.

## Home Fires

- **Backpack → Mica** gives you a bearing to the eastern shore of Mirror Lake. Bring first aid from the ranger post or smoked trout. Help Mica, pet her and start a search. Walk behind her. She waits if you fall behind. Approach each uncovered box to take supplies. There are six in the valley.
- Pet Mica every six game hours or share smoked trout to build trust. Higher trust reduces the energy cost of digging. Ask her to stay or go home to rest. A dog shelter doubles her recovery at home.
- **Journal → Search and rescue → Radio** unlocks after two caches. Check the requested item before accepting on foot outside. Take a log and follow Mica to the caller within six game hours. You can resume tracking from the radio. Approach the hiker, build a fire nearby and offer the requested food or drink. You need 20 minutes of fuel. Success puts fuel, scrap and wire in your cupboard and unlocks another call after 12 hours. Five routes rotate. If a call expires the next one opens after three hours.
- **Backpack → Build** lets you place structures within 19 m of the front door. Pick a plan and walk or look around to move the preview. Rotate in 45° steps. Mint indicates a valid site. Desktop shortcuts are R to rotate, E to confirm and Escape to cancel. Construction draws from your pack and then the cabin cupboard. Approach an installation to use it, move it or recover its materials.
- Build a turbine with three scrap, two wire and a log. The **Power** panel controls automatic dusk lighting, the heater and the snow melter. Wind rises during storms. Lights have first priority when power runs low. Add a battery bank to increase capacity from 2 to 6 kWh. Up to four trail lanterns can mark your approach.
- Collect a bottle of safe water for every two powered hours from the snow melter. Use the wood shed once per day for two loads of firewood. Load a trout and a log into the smokehouse and collect two portions after three hours. Wood and finished smoked fish go into cabin storage.
- On clear nights, look above the treeline for the aurora.

## Expeditions

- Choose **Guide** in Map or Journal to follow a direct compass bearing. Select **Unpin** to clear it. Orange stakes mark the packed routes. The compass points directly to your destination, so steer around obstacles.
- Find a fishing kit and wool lining at the ranger post. Wear wool from the pack. At Mirror Lake, cast by the red flag. Watch the red float disappear and tap Reel in before the fish escapes.
- Get tools and canvas at the logging camp to insulate the cabin. Take a belt and tools from Birch Garage to repair the parked snowmobile west of home. Push forward, steer sideways and pull back to reverse. Park to use other objects. Fuel cans refill 50% of the tank each.
- Take three scrap and three wire home from the freight yard. Make three relay kits in the workshop. Visit the three relays in any order, peak each receiver above 93% and connect it. Broadcast from Summit Base to unlock a daily exchange. The journal tracks the next request. Rewards go to that site's storage.
- Search an outpost once every 24 game hours for more materials. Pick pine tips, berries and firewood beside trails. New outdoor resources replenish after 24 hours.
- Open Field outdoors to light a campfire. The fire keeps you warm nearby. Feed it, make a bedroll to sleep beside it or clear the camp. Elk Lookout also offers a bunk and stove.
- Visit the five deer habitats from the wildlife album. Look toward a deer within 39 m to photograph it. Approach quietly. Closer pictures replace previous shots.
- Build a window planter at home. Plant a berry or pine tips with boiled water. Crops need 18 growing hours at 3°C or warmer. One watering lasts 14 growing hours. Harvest six portions into the shared cabin storage.

## Saves

Autosave runs every 12 active seconds, after interactions and when the page is hidden. Options has an independent manual checkpoint. Starting over replaces the autosave. Saves from versions 2 through 5 receive the new systems when loaded. Progress and the five-photo album stay in this browser on this origin. Before changing links, use **Pack → Options → Files** to export the current journey and manual checkpoint separately. Import a JSON file to the manual slot only after reviewing its in-game day and export date. **Load → Continue** makes it the current journey and replaces autosave. The game cannot access another origin’s browser storage.

## Project structure

- portable.mjs validates exported JSON before import. trail.js draws the markers and fading tracks. storm.test.mjs covers Storm Watch and portable saves.
- homestead.mjs and cabin.js run construction, the power grid and cabin equipment.
- mica.js animates Mica and handles local pathfinding. rescue.mjs and hiker.js run the rescue calls and the hiker animation.
- coast.mjs simulates the cable car, waves, vessel, salvage and beacon. maritime.js renders the shore and water.
- game.js handles real-time input, camera, interactions, vehicle physics and rendering.
- survival.mjs owns the calendar, weather, thermal model, inventory, crafting and saves.
- journal.js and field.css implement menus. The map uses the same coordinates as the world.
- valley.mjs and sites.js describe locations, routes, forage and expedition progression.
- terrain.mjs and wilderness.js build and cull the outer terrain, forest and structures.
- world.js builds the central forest, cabin, weather, wolf, props and hands.
- animation.js animates deer, snowmobile, fishing, camps and crops.
- sound.js synthesizes ambient, vehicle and interaction sounds.

## Current limits

The valley and coast span about 760 metres east to west. Water travel is limited to the skiff. Up to five camps and 64 loose objects can be saved. Outposts share a shelter design, wildlife uses simple local movement, and the vehicle is a terrain-following arcade simulation. This browser alpha has no native store release or account sync. Character dialogue is subtitled. Physical device graphics and installation still need testing. On slower devices choose Battery saver in Options.
