# Chocholná → Kykula

## Playing

Finish stage 16, then choose **17 · Kykula** on the result screen or the fourth chapter map. The 3,110 m Christmas Adventure leaves a market, winds through Lantern Woods and climbs to the sleigh rescue. At 1,280 m, steer left for the timber bridge or right for the 15 m jump and airborne presents. Both routes meet at 1,772 m before the final 185 m of elevation gain. On Easy and Normal, missing the jump returns you to the checkpoint before the fork. Hard uses the usual single attempt.

The campaign uses the rally course in `routes.ts`, nine snowman groups, swinging logs and curved pickup trails. It shares the other stages’ pines, cottages and road geometry. The garage test drive opens the short yard.

## The summit storm

The forest thickens between the village and the fork, then returns just beyond the merge. At 1,800 m, the road changes to packed snow for the rest of the climb. Snowfall builds over the next 100 m. Use the lanterns, red rails and turn signs to follow the road. Reduced motion limits the drifting flakes and increases visibility.

The storm follows the tractor’s position, including after a checkpoint restart. The road uses the existing packed snow grip. Wind on the tractor is capped separately from the visible gusts. A plough can push loose snow aside and the storm refills the tracks.

Run `npm run kykula` to check both routes, snow depth, storm visibility and loaded trailer restarts. For camera comparisons, run `STAGES=17 PREVIEWS=1 npm run landscape:views`. The final four frames disable snowfall and fog from the storm to show the slopes beyond the guardrails.

## Historical map and landmarks

The following reference describes the original mapped routes. The campaign now uses a fictional course.

[Open the comparison gallery](Kykula-gallery.html) to switch cameras and see the campaign route and historical full-length reference, the route outline, the elevation samples and earlier road-object captures. The interactive objects use the original collision and collection events. Additional trim disappears in the distance or on impact. The original wooden crate was hard to see at night, so the finished road props receive a small amount of fill light.

The open-routing response measured 10,788 m. Projected metre stations run to 10,786 m. The two road snaps were 20.50 m and 0.07 m from the supplied start and finish respectively. The full game route follows the ordered bearings with a 27 m smoothing window. The maximum difference from the projected centreline samples is approximately 23 m, including accumulated drift. The DEM samples start near 220 m and finish near 678 m. The smoothed full drive rises about 442 m net with about 494 m of cumulative ascent. The story drive is 3,110 m, with about 166 m of ascent. It preserves the first 205 m and last 260 m at full station scale.

| Full drive | What to look for | How it was made |
| --- | --- | --- |
| 0–205 m | Chocholná frontage, gates, first turn | Local street bearings, mapped house spacing and roof axes. The façades and paint are illustrative. |
| 1.48–1.61 km | Village edge | Building density falls away, with paired roadside poles. |
| 3.15–3.4 km | Valley entrance | Sampled near and far forest edges and snowbanks. |
| 8.81–8.95 km | Upper clearing | Open slope, grade change and a short guardrail. |
| Last 260 m | Stará škola and Kykula | The mapped school footprint is on the right, about 72 m before arrival. A parking area, two information boards and a guidepost mark the final bend. |

The geometry is an OpenStreetMap reconstruction. Independent confirmation of Google's exact turn choices, street-level building likeness and recognition by a local driver remains outstanding. The 377 candidate footprints are filtered for space. Roof forms, windows, fences, tree species, roadside furnishings, snow and the mountain backdrop are stylized. Side roads are visual cues, not navigable branches. The physical travel corridor is wider than a narrow local street for the largest tractors.

## Data and rebuild

The generated geographic database in [kykulaData.ts](kykulaData.ts) is available under the [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/). © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Supply this file and notice with redistributed builds. Original game code and models are separate. No proprietary map tiles, addresses, street-view photography or third-party building meshes are embedded.

The build uses five-metre samples with local east and south coordinates, height, four forest bits and two lateral elevation differences. Each building has a station, lateral offset, width, length and rotation. Junctions use station and angle. The source data is frozen in the generated file. Refreshing from live services may change it.

1. Save the [OSRM driving result](https://routing.openstreetmap.de/routed-car/route/v1/driving/17.9464588,48.8698885;17.8707413,48.9198791?overview=full&geometries=geojson) as path.json.
2. Save the [OpenStreetMap XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=17.865,48.864,17.951,48.924) as map.xml. Download the three complete forest relations [1629216](https://api.openstreetmap.org/api/0.6/relation/1629216/full), [1629221](https://api.openstreetmap.org/api/0.6/relation/1629221/full) and [9108471](https://api.openstreetmap.org/api/0.6/relation/9108471/full) as numbered XML files.
3. Save [AWS Terrain Tiles N48E017](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N48/N48E017.hgt.gz) as height.gz. See [Terrain Tiles attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The generator uses bilinear interpolation and the game smooths and caps grades.
4. Run the following in the project directory. Keep raw map extracts outside published assets.

```sh
python3 scripts/kykula.py path.json map.xml height.gz 1629216.xml 1629221.xml 9108471.xml
npm run build
npm run offline
node kykula.test.mjs
node kykula-views.mjs
node scripts/kykula-gallery.mjs
```

With Vite on port 5187, run `node kykula-browser.mjs` to check the desktop garage, finale and pending rescue. Run `OFFLINE=1 node kykula-browser.mjs` for the network-disabled touch layout. The capture script uses an isolated server and injects its controls only into the test browser.

## Compatibility and verification

The existing 16 score slots, bells, trials, lessons and deliveries stay separate. Level 16 unlocks Kykula. Old finished version 7 saves retain the card. New saves set pendingRescue on arrival, bank the drive payout once and set kykulaDone after the rescue. Continue can reopen a pending rescue. Standalone and hosted saves use their respective browser storage.

Both the campaign route and full-length reference use distance-culling and instancing. Geometry is currently constructed on entry and culled in sections, without on-demand geometry streaming. Long rides retain a lower-resolution tiled snow atlas across the whole drive. Existing sets are released when changing level. Software-rendered browser tests verify functionality and capture appearance. They do not measure physical laptop or phone frame rates.

## Historical test record for the mapped route

- The simulation completed all 24 tractor, length and style combinations and eight additional Little Rusty runs with loaded trailers, with zero recoveries. Normal-mode automated times for Little Rusty were 280–282 seconds and 964–967 seconds.
- The original campaign suite passed 576 driving combinations, 2,304 towing comparisons, 2,646 axle configurations, 720 jump cases and 48 delivery runs. The graphics checks also covered the pickup masks, contact events and reduced motion.
- Offline Chromium opened the 15,927,946-byte gift without networking, drove the route selection flow at 844 × 390, switched cameras, returned to the garage with the original balance and opened the story drive.
- Fixed Low captures from seven points in each length and camera used 119–236 reported draws and up to 185,989 triangles. One local Node run constructed each full landscape in 1.69–2.23 s and each short landscape in 0.53–0.68 s, excluding shader compilation and GPU upload.
- The gallery compares two earlier object frames with the current game. It does not cover every material at every point during impact. It includes a further close-up of the coin and 28 landmark frames.
- Browser campaigns reached the rescue and card with all eight lessons completed and with all eight skipped. A separate desktop test restored a pending rescue after a page reload.
