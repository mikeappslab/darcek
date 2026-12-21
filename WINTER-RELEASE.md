# Winter driving verification

The website is in [dist](dist/). The standalone [Jurko.html](Jurko.html) is 15,768,045 bytes, below both the 75 MB target and the 100 MB ceiling. The local preview served byte-identical copies of the release index and game, application and vehicle bundles.

## Gameplay checks

| Test | Result |
| --- | --- |
| Driving matrix | 576 runs passed on the main roads and shortcuts. |
| Geometry | 2,646 axle combinations passed with 51 mm minimum conservative clearance on fitted guards. All six seated rigs passed the steering, sleeve, reduced motion and reset tests. |
| Suspension and terrain | 720 jump cases, 32 routes and 64 junction approaches passed. |
| Progression | Both 16-stage campaigns passed in Chromium with the automated driver and a shortened post-finish wait. One completed eight missions, the other skipped them. All 16 cash challenges passed. |
| Rewards | 13,500 generated answers passed with 1,020 available mission coins. Twelve consecutive normal zombie hits paid 110 coins including the 50-coin bonus. Replay preserved time, score and rewards. |
| Encounters | 330 main-road zombies, eight shortcut groups and the legacy time trials passed. Six forest encounters passed shoulder and escape-lane checks with dressed scenery at three approach speeds and all three difficulties. |
| Pickups | All seven types passed with reverse, slow and fast approaches, misses, both ploughs, simultaneous collection and one-time rewards. An additional 180 Three.js mesh checks verified camera switching, visible misses, reverse approaches, restored item sizes and replay on both routes. |
| Browser | The production website passed the Chromium keyboard test, including lights, camera changes, purchases, restarting and saving. Garage fitting, purchases, practice, restart, camera switches, jump, recovery, melting, reduced-motion finale and version 3 and 6 save migration passed. Version 7 remains the active format. |
| Offline | Local file mode in Chromium with networking disabled passed touch driving, camera and light switches, portrait controls, purchases, audio decoding, restart and persistence. The independent settings, garage and cockpit visual check also ran from the file. |

## Pictures and audio

The gallery contains 48 matched pairs. The 18 vehicle views cover factory wheels, rear rocket mounts and steering lock with compression and damage. Seven first-person views follow pickups, three show the forest approach and 20 compare both cameras and light states across the five night races. The gallery loaded all 96 images and both 12-second stereo samples offline. Additional night captures covered Low, Medium, Automatic, High and Ultra at a climb, descent, crest, bend and fork.

All 40 packaged sounds passed Chromium decoding, duration, signal and clipping limits. All 28 recorded loop joins passed the seam test. The new offline mix peaked at 0.792 of full scale, with 0.081 RMS, 23 simultaneous sample sources at peak including loops and fading tails, and a silent muted tail. No paid generation ran. See the [audio source and treatment notes](assets/MANIFEST.md#driving-audio).

## Performance limits

The simulated 60, 75, 90, 120 and 144 Hz movement tests passed. The browser test recorded zero repeated moving poses at a simulated 120 Hz cadence. The following Low-preset snapshots are renderer counters, not total process or GPU memory.

| Scene | Draw calls | Triangles | Geometries | Textures | Active audio sources |
| --- | ---: | ---: | ---: | ---: | ---: |
| Snow Zombie Valley after impacts | 318 | 158,498 | 48 | 6 | 6 |
| Christmas Village at night | 594 | 193,622 | 46 | 5 | 5 |

Chromium used SwiftShader software rendering at 800 × 450 with concurrent browser tests. During the approach, median CPU submission was 5.5 ms, while wall-clock frame intervals were 533 ms median and 800 ms at the 95th percentile. Night CPU submissions ranged from 4.1 to 6.4 ms. This setup ran far below real time. It cannot verify 60 FPS on a laptop or 30 FPS on a phone. Physical-device graphics testing and playback on speakers and headphones remain outstanding.
