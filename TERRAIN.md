# Snow, roads and cargo missions

For the implemented controls, mission routes and tests, see [Winter deliveries](HAULING.md). The design research below records the original proposals.

## Landscape checks for all 17 tracks

The main road and shortcut share a continuous landscape built from both elevation profiles in `hills.ts`. The ground extends beyond the fog range. A height limit beneath nearby roads protects lower switchbacks. The original road mesh still defines the driving surface. Snow and rock faces descend from exposed edges, while bridges and jumps keep their original openings.

Run `npm run terrain` to drive all 34 paths, check the junctions, and sample the ground under both tyre lines and 65 metres to either side. Run `npm run landscape:views` to capture the fork, bridge or main crossing, shortcut approach, shortcut exit, merge, jump approach, finish approach and event on each map. Each row reads left to right. Track 17 also includes forest, summit and clear weather checks.

Use `QUALITY=high SHOTS=/tmp/high npm run landscape:views` to compare High with the default Low. Set `STAGES=4,9,12,13,14,16,17` for the exposed cliff routes. Each log entry gives the station in metres, draw calls and triangles. These counts describe the sampled views and do not measure frame rate.

## Try the changes

In **Garage → Test drive**, preview either plough and accelerate straight ahead. Snow lies across the gravel between 6 and 49 metres, before the ice. Try backing up and following your cleared line, then offset the tractor a little. Only the wing that reaches fresh snow should throw a full plume.

| Stage | Where to look | What to compare |
| --- | --- | --- |
| 1 · Christmas Village | 54–145 m | With tyres alone, two impressions remain. With a plough, the centre line emerges. Little Rusty clears approximately 3.38 m with the standard blade or 4.38 m with the heavy one. |
| 2 · Frozen Farm | Around 250 m | Glints on shallow puddles, dark ruts and clods thrown behind the rear wheels. |
| 3 · Whispering Forest | Around 90 m | A packed blue base beneath the powder. This trail has no asphalt under it. |
| 8 · Christmas Highway | 118–199 m | Headlights illuminate the drift, banks and markings. |
| 14 · Blizzard Pass | Around 745 m | Compare the chase view, cockpit and reduced motion. Gusts vary with race time. |

Existing garage prices, rewards and handling apply. English and Slovak equipment descriptions now explain clearing. Fresh snow gradually refills tracks and banks after five seconds. They persist in clear weather and reset on restart. The visual snow layer does not change tyre grip, jump geometry, obstacle rewards, time trials or the original driving penalties.

## How the terrain works

- **Surface detail.** A seeded 512 × 512 texture packs grit, clods, larger patches and sparse glints. World coordinates keep the grain consistent on turns. The shader varies surface colour, normal and roughness to distinguish powder, exposed pavement, wet soil and ice. The principle is to spend detail close to the camera. The game uses a strip along each route with a matching row of vertices on either side of every join. Full terrain clipmaps would make more sense for an open world. [GPU-based geometry clipmaps](https://hhoppe.com/proj/gpugcm/) and [Three.js physical surface properties](https://threejs.org/docs/pages/MeshStandardMaterial.html).
- **Contact memory.** Each route has a separate tiled texture for compression, bank height, tread and the fraction cleared. Low uses 8 samples per route metre, Medium 12, High and Ultra 16. The finest grid has four times the original contact samples per unit area. The shortcut allocates only its own interval. Full uploads on reset prevent old tracks returning. Driving uploads changed rows. [Three.js texture updates](https://threejs.org/docs/pages/Texture.html).
- **Snow and plough.** Added wind deposits to selected asphalt and gravel sections on 13 main routes, plus suitable shortcuts and the test drive. The two halves of the V sweep from their previous contact to the new one at 60 Hz. Each wing gathers loose snow, builds an edge ridge and drives its own rolling snow and spray. A V is useful for opening a path through snow. A future angled blade could push snow to one side for a widening pass. [BOSS plough positions](https://info.bossplow.com/blog/blog/bid/108090/how-to-guide-plowing-with-your-boss-snowplow-power-v).
- **Particle limits.** Snow powder, heavier pieces, gravel and wet soil share a pool of 126, 310, 480 or 640 slots by preset, capped at 48 in reduced motion. Speed, contact, wind, gravity, drag and terrain height drive the motion. Plough sound and tractor coating follow the remaining snow. A separate rolling pool decorates recent banks with 3D lumps. The underlying banks remain in the texture. This is a visual approximation. The snow quantity is normalized, the banks have a height limit and individual particles do not add mass back to the surface.
- **Storms.** Blowing snow reduces surface visibility. The game layers wind-driven snow near the ground, streaks in the beams, denser flakes, sky haze and a changing fog range. At 745 m and 4.47 s in the scripted Blizzard Pass capture the far fog distance changed from 70.3 m to 41.0 m, or 59.7 m with reduced motion. Visibility opens up around junctions, jumps and the rail crossing. These are game distances, not a meteorological simulation. [US National Weather Service](https://marine.weather.gov/glossary.php?word=Blowing+snow) and [Three.js fog](https://threejs.org/manual/pages/fog.html).
- **Roadside scale.** Frosted tufts, reeds, capped rocks and gravel share two instanced batches. A rolling window changes every ten route metres. Seeds depend on stage and station so reversing restores the same props. Junctions, launch areas, bridges and cliff edges have exclusions. These details have no collision bodies. [Three.js instancing](https://threejs.org/docs/pages/InstancedMesh.html).

### Original world detail priorities

1. **Blend the banks into their surroundings.** Use slope, concavity and a wind direction field to make drifts thicker behind rocks, fences and cabin corners. Bake that information into static vertex data. Preserve visibility of route arrows and take-off lips. Compare a village, the quarry and the pass in the same lighting.
2. **Give distant landmarks a clear silhouette.** Add a second ridge with a distinct outline for each mountain stage. Use simplified shared meshes for mid-distance pines and reserve branch geometry for nearby trees. Check for popping while driving in reverse and during jump replays. [Three.js levels of detail](https://threejs.org/docs/pages/LOD.html).
3. **Let storms refill old tracks.** Store the last snowfall time per tile. Apply a small accumulation when revisiting a tile rather than updating the entire route every frame. Preserve recently cleared lanes long enough for children to see their work. This would change the current persistent-clearing rule, so it belongs in a separate playtest.
4. **Profile on devices before raising budgets.** Compare frame times and memory in the village, dense forest, farm and pass. First reduce distant vegetation and soft particle overdraw if necessary. Keep wheel stamps, the road corridor and the number of physics steps constant.

## Cargo attachment research

**Recommendation — start with a short, single-axle gift trailer.** Its compact body can fit the village and its load is easy to count from the chase camera. A real single-axle three-way tipper supports a tractor drawbar and multiple unloading directions. Use that construction for an original rounded red trailer with wood slats, brass latches and a hinged tailgate. Keep presents upright and animate the elves unloading them. [PRONAR T654/2](https://pronar.pl/en/produkt/trailer-pronar-t654-2/).

| Later attachment | Mission idea | Design consequence |
| --- | --- | --- |
| Low flatbed with removable stakes | Collect hay bales for the reindeer in Frozen Farm. | Snap each bale to a visible cradle. The longer deck needs a wider exit from the barn. [PRONAR bale platforms](https://pronar.pl/en/oferta/bale-trailers/) |
| Forestry trailer with uprights | Bring short logs to the sawmill in Lumberjack Valley. | Two supports keep logs contained. Add a scripted crane at the depot after the basic trailer works. [KESLA forest trailer](https://kesla.com/en/news/article/kesla-introduces-a-new-generation-forest-trailer) |
| Side-tipping winter wagon | Bring grit to a village depot after a storm. | Reuse the short chassis. Animate one side opening only while parked. [PRONAR tipping system](https://pronar.pl/en/produkt/trailer-pronar-t654-2/) |

### First optional mission

Give Jurko a loan trailer at the market. Load three colour-coded parcels and guide him to a lit stopping bay at the workshop. Show the three parcels as icons in the cockpit. Stop to unload and light one workshop window per parcel. Offer a skip in both languages and leave normal races and records alone. In the playable version, the cockpit reports the cargo count in words. The grit wagon tips through a rear gate.

### Implementation and acceptance checks for the trailer

1. Add a rear attachment slot independent of the front blade. Start at the existing pin in `models.ts`, local position `(0, 0.76, 2.31)`. Transform it through the tractor scale and rear articulation. Check full-lock clearance with twins, tracks, the rear counterweight and rocket jets on all six models.
2. Add a trailer state to the fixed step. Constrain the axle to one drawbar length behind the hitch. At each step project hitch movement onto the trailer’s lateral axis to update yaw, then reconstruct the axle and sample the ground at both wheels. Blend pitch and roll over bumps. Limit the hitch angle and offer gentle reverse steering assistance before jackknifing. Render interpolated poses and give trailer tyres separate contact IDs.
3. Sweep the trailer’s corners through both routes before choosing delivery bays. For the first mission use the easy main road and bypass long jumps. Keep a single world-space pose across a fork and project the axle onto the relevant branch while the tractor and trailer straddle the join.
4. Store cargo IDs and delivery status with the checkpoint. A recovery straightens the trailer behind the tractor and restores the cargo. Award each delivery once. Record hitch and cargo poses for replays without invoking pickup or reward code.
5. Exercise the test yard first. Verify reversing, a full circle, a slope, a narrow gate, both cameras, mobile controls and a recovery. Then test a full delivery, skip, restart, duplicate trigger and save migration in English and Slovak. Add missions only after those checks pass.

## Reproducing the checks

Run `npm test`, `npm run terrain`, `npm run matrix` and `npm run mix`. The road tests include all 48 combinations of vehicle, blade and graphics preset on the same straight pass. The second pass should produce zero new blade load. The offset pass should load one wing more than the other. The junction checks cover both routes in all 16 stages.

The comparison tool uses fixed positions, seeded effects and 60 Hz scripted wheel contacts. It is for reviewing surfaces and sightlines. Use the regular driving checks for gameplay and physical devices for frame-time measurements.

```sh
ROOT=/absolute/path/to/earlier SHOTS=/tmp/j-road-before npm run terrain:views
SHOTS=/tmp/j-road-after npm run terrain:views
node scripts/terrain-gallery.mjs /tmp/j-road-before /tmp/j-road-after Jurko-terrain.html
npm run build
npm run offline
URL="file://$PWD/Jurko.html" node check.mjs chromium --touch
```
