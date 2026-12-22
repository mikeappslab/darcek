# Winter deliveries and working ploughs

## Play

Open `Jurko.html` in a WebGL 2 browser, or use the website. Both builds include English and Slovak.

- **P** raises or lowers a fitted plough. On touch screens use the arrow on the plough button. The button goes gold when the blade reaches the road. Raising it immediately ends the extra reach, impact protection and clearing.
- **E** loads or unloads a parked trailer. On touch screens use the gold button beneath the arrow. A second press skips the transfer. Each operation takes 3.6 seconds without a skip.
- **C** switches between the seat and chase view. A side view shows the transfer. Reduced motion uses a stationary chase camera.
- Use **Garage → Trailers** for a test drive or purchase. Preview an empty or loaded trailer with a paint colour, rim design, festive trim and lights. Save and hitch to use that setup in races. Detach to drive alone.

Choose the green job button on an unlocked stage to start a delivery. An owned matching trailer uses its saved style. Otherwise the game lends the standard trailer for free. Each job starts empty. No delivery requires a plough or a purchase.

| Map stage | Route | Cargo | Purchase | First delivery |
| --- | --- | --- | ---: | ---: |
| 1 · Christmas Village | Market to workshop | Three presents | 200 | 80 |
| 2 · Frozen Farm | Meadow to barn | Two hay bales | 300 | 100 |
| 6 · Lumberjack Valley | Timber yard to sawmill | Three logs | 450 | 120 |
| 14 · Blizzard Pass | Pass depot to road crew | Grit | 550 | 140 |

Deliveries now start at the beginning of each story route. Load 12 m from the start and haul the cargo to the finish. Delivery roads continue across the race jumps. The tipper unloads through its rear gate. The approach slows automatically in each bay. Park the trailer inside the markers, or reverse to approach again. A recovery keeps the load. A restart returns to pickup. Leaving early keeps the reward available. Completed jobs can be repeated for fun. The four first completions add 440 coins independently of the 1,020 available lesson coins.

## Free Ride · Voľná jazda

Choose Free Ride on the main menu. The garage sits on the left of the home village street. Stop nearby and press **E** or tap the gold prompt. The garage, upgrades and wallet are shared with the campaign.

- Use **WASD**, the arrows or touch controls to steer, drive and reverse. **Space** brakes and **Shift** boosts. With a plough fitted, use **P** to lower the blade before clearing drifts and raise it after the pass. **C** changes the camera, **H** honks and **L** switches the headlights.
- Open **J** or **Jobs** to accept or cancel a contract. The first marked stop supplies any required trailer. Use **E** at each stop. The time bonus starts after pickup. Even a late or damaged shipment earns base pay. Slow down off road and straighten the trailer inside the gold circle.
- Tap the minimap or press **M** for the valley map. Pick a destination when off duty. During a job, follow the gold trail. Explore the shore and woods for hidden routes. The narrow forest trail stays out of towing directions.
- **R** returns the rig to a road with its load. Recovery costs 10 condition points during a job, or 20 for fragile cargo, before protection upgrades. Use **Esc** for the pause menu and touch recovery.
- Your browser saves the rig, cargo, transfer, job, time left and discoveries under `ride` in the same local save. Jobs pay on every completion. They leave story unlocks alone.

Free Ride uses the Normal story driving model regardless of campaign difficulty. Reverse assistance uses speed along the tractor’s heading so it works in any direction.

Run `node trails.test.mjs` to compare handling across tractors, surfaces and loads. Run `npm run free:views` for the two-way road, snow imprint and contract checks. After `npm run offline`, run `npm run free:offline` for the standalone browser checks.

## Simulation

- The fixed 60 Hz simulation samples the first 25 metres once per drive. Five metres of loose snow above 0.1 starts the blade down. This includes stages 3, 5, 10 and 12–16 and the test yard. Delivery spawns use their own road section. Checkpoint recovery preserves the command.
- Each route stores half-metre-wide spans of disturbed snow. Each span gets five seconds before fading. Local weather determines the refill rate. The strongest storms fill a cleared strip in about 37 seconds including the grace period. Clear roads keep their marks. Pauses, replays, transfers and recovery do not advance the snowfall clock. Rendering quality changes density and detail independently of the ground solver.
- The hitch follows the rear frame. The axle follows the drawbar over both routes, with independent contact offsets, bounded articulation, reverse assistance and an airborne phase. Cargo is secured. Loaded deliveries change acceleration, hill climbing, braking and suspension. Race trailers are followers and have no independent obstacle collisions. Time trials park the trailer, as does the final rescue scene.
- The optional `haul` field in version 7 saves stores purchases, selection, cargo choice, four visual styles and completed jobs. Temporary loans, test previews, live snow and partial transfers are session state.

## Release checks

| Check | Result |
| --- | --- |
| Simulation | 576 baseline drives, 2,304 loaded comparisons, 720 jump scenarios and all 16 cash challenges passed. Loaded drives matched finish position, time, health, points, coins and landing distance. |
| Geometry | 2,646 axle combinations and 8,736 hitch poses passed. The latter compare the simulation with a Three.js transform under steering, slope and reversal. |
| Deliveries | 48 completed drives covering every tractor and job with loaned and customized equipment, plus recovery, skipping, reverse, load handling and duplicate reward tests. |
| Terrain | 32 routes and 64 junction approaches passed. Both blade positions were tested across six chassis, two blades and four presets. Additional tests cover raised impacts, mid-pass gaps, refill, repeated passes and single-wing spray. |
| Campaign | Chromium completed all 16 races and the sleigh rescue twice. One run included all eight lessons and four deliveries, the other skipped all optional activities. |
| Packaging | The local website matched the built index and passed Chromium keyboard play. The 15,814,216-byte standalone file passed the Slovak touch test with networking disabled. It covered a rejected purchase, saved paint, reload, raising the plough, cockpit driving, parking, loading, skipping, restarting and leaving without payment. |
| Presentation | The garage, audio, school and camera checks passed, including save migration, snow coating and melt, impact replay, camera changes on jumps and recovery. The offline comparison gallery has 25 scenes with eight split views and two scrub controls for motion. |

The browser harness uses deterministic simulation steps or scripted camera positions for repeatability. The gallery's refill shot advances the snow clock by 90 seconds while keeping the camera and weather view fixed. Screen captures and software rendering do not establish laptop or phone frame rates. Physical-device frame time, thermal behaviour and touch ergonomics remain unverified.

## Reproduce

Run the browser checks against a development server for tests that intercept TypeScript modules. Use an isolated browser profile for the test saves.

```sh
npm test
npm run geometry
npm run terrain
npm run matrix
npm run haul:matrix
npm run build
npm run offline
SHOTS=/tmp/j-haul-shots npm run haul:offline
URL="file://$PWD/Jurko.html" node check.mjs chromium --touch
export URL=http://127.0.0.1:5173/
npm run garage
npm run camera
npm run school
npm run audio
npm run mix
FAST_RESULTS=1 DELIVERIES=1 npm run campaign
FAST_RESULTS=1 SKIP_LESSONS=1 npm run campaign
ROOT=/path/to/baseline SHOTS=/tmp/j-haul-before npm run terrain:views
SHOTS=/tmp/j-haul-after npm run terrain:views
CLIPS=1 SHOTS=/tmp/j-haul-shots npm run haul:views
node scripts/haul-gallery.mjs /tmp/j-haul-before /tmp/j-haul-after /tmp/j-haul-shots Jurko-hauling.html
```


## Renderer measurements

The following pairs give the previous and current values in that order. The instrumented Chromium run used SwiftShader, the Low preset and a 1024 × 576 viewport. Each sample synchronizes WebGL with a one-pixel readback. The scene setup column includes vehicle preparation, a scripted pass and the first JPEG capture. Resource counts come from Three.js and do not measure memory in bytes.

| Scene | Draws | Triangles | Geometries / textures | Setup ms | Median synchronized step ms |
| --- | ---: | ---: | --- | ---: | ---: |
| Village | 278 → 278 | 166,955 → 168,395 | 44 / 6 → 44 / 6 | 6905 → 5294 | 1610 → 1214 |
| Forest | 269 → 269 | 175,789 → 179,469 | 50 / 6 → 50 / 6 | 6841 → 5986 | 2005 → 1547 |
| Farm | 286 → 287 | 117,136 → 118,096 | 52 / 7 → 52 / 7 | 8859 → 5785 | 1437 → 1185 |
| Blizzard Pass | 352 → 352 | 157,561 → 160,121 | 61 / 7 → 61 / 7 | 4845 → 4850 | 1550 → 1481 |

The new scenery cost at most one extra draw and 3,680 triangles in these samples. Six synchronized steps per scene, software rasterization and concurrent browser checks make the timings unsuitable for estimating gameplay FPS or inferring a speedup. Reproduce the diagnostic by setting `PROFILE=1 ONLY=heavy,forest,farm,storm QUALITY=low` on each terrain capture command. Physical laptop and phone testing is still needed for the 60 and 30 FPS targets.
