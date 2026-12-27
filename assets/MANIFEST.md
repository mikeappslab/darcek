# Christmas graphics assets

| Asset | Origin | Rights and use | Modifications |
| --- | --- | --- | --- |
| `tank.blend`, `tank.glb` | Original Blender source in [scripts/tank.py](../scripts/tank.py) | Created for this project | Lynx 55 hull, turret, gun, wheels and links. The editable file has a 121-frame preview. [tankRig.ts](../tankRig.ts) animates the exported assemblies and instances 120 shoes and 14 wheels. |
| `engine0.glb` through `engine5.glb` | Original Blender source in [scripts/models.py](../scripts/models.py) | Created for this project | Rounded body panels, radiator, badges, fasteners and side vents. The runtime binds the purchased paint. |
| `trim0.glb` through `trim5.glb` | Same Blender source | Created for this project | Additional tubing, mirrors, bezels, steps and vents for High and Ultra. The Snow Beast trim leaves both track covers to the dynamic [wheel guards](../fenders.ts). The index matches the engine and fleet entry. |
| `jurko.glb`, `bonnet.glb` | Same Blender source | Created for this project | Jurko's face, hair, cheeks and knitted hat attach to the animated head. Facial features, clothing and limb pivots live in [models.ts](../models.ts). |
| `snowball.glb` | Same Blender source | Created for this project | An irregular smooth snow sphere shared by character bodies and heads. |
| `rough_wood_diff_1k.jpg` | [Rough Wood by Poly Haven](https://polyhaven.com/a/rough_wood) | [CC0](https://polyhaven.com/license) | Original 1024 × 1024 JPEG. The game tiles the texture and uses it to modulate colour and bump on timber. |
| Snow, terrain, tyre surfaces and metal | Procedural geometry, noise and masks | Created for this project | Generated locally, including offline. |
| `public/cover.png` | Existing project artwork | Retained for this game | Unmodified |

The wood file has SHA-256 `abc46d8e3163d911220f4ec3a4043b68d2b0c6d750513f80871211acfefb2a98`. [The source JPEG](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rough_wood/rough_wood_diff_1k.jpg) is only needed to replace a missing file.

## Regenerating models

Rebuild the tank separately with Blender 4.5 using `blender --background --factory-startup --python-exit-code 1 --python scripts/tank.py` from the repository root. This replaces both tank files.

Use Blender 4.3.2 in background mode from this repository. This runs in a fresh Blender session, clears the default scene and replaces generated GLBs.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models.py
npm run build
npm run offline
```

All transforms use metres in the tractor's local suspension frame. The export converts Blender axes to Three.js with Y up and negative Z forward. The vehicle uses separate runtime joints for wheels, steering, the articulated rear axle, attachments and the driver. This keeps those moving parts and all wheel configurations independent of the exported shell. The browser only needs WebGL 2. File URLs for these models and the timber texture become data URLs during the offline build.

## Driving audio

The existing project bank consists of 40 ElevenLabs sound effects. [The clip list](../scripts/sounds.csv) records the source descriptions, durations and loop flags. This revision keeps the existing MP3s intact in the website and standalone game. No external recordings, new service calls, account credits or additional attribution were used. The original account plan and generation dates are not documented in this checkout. Confirm the original rights before distributing that bank publicly.

[The new Foley generator](../foley.ts) produces nine original PCM sounds locally at 24 kHz. The project can bundle that code in both builds without extra assets or third-party attribution. The starter combines a cranking shaft, a changing pulse rate, filtered noise and a diesel catch. The two mechanical loops use integer cycles. The remaining layers are short one-shots. Their random sequence is seeded.

### Listening notes and treatment

| Files or generated layers | Assessment and use |
| --- | --- |
| 0-idle, 0-cruise, 0-load | Distinct uneven knock. Retain part of the idle rhythm through the transition to load. |
| 1-idle, 1-cruise, 1-load | Even low rumble. Attenuate high frequencies in the enclosed cab. |
| 2-idle, 2-cruise, 2-load | Strong clatter at rest and broad pulling note. Add separate rollers only with belts fitted. |
| 3-idle, 3-cruise, 3-load | Sustained high buzz. Reduce idle gain and pitch, filter the upper range and shorten the response to rev changes. |
| 4-idle, 4-cruise, 4-load | Distinct low pulses. Retain the lower register under load and crossfade into engine braking downhill. |
| 5-idle, 5-cruise, 5-load | Strong low end, loud cruise. Normalize the levels, add the steering pump and increase twin tyre weight. |
| snow, deep, ice, mud, gravel, asphalt, bridge | Preserve crunch, hiss, fracture, splash, stones, low rumble and plank rhythm. Set per-surface gains, fade out in the air and reuse short fragments for impacts. |
| wind, thrust, slip | Layer according to weather, boost and tyre slip. Keep the high-frequency exterior quieter inside the cab. |
| shift, takeoff, land | Short mechanical and suspension cues. Vary landing strength with mass and impact speed. |
| snowman, wood, crash | The old snowman clip has a metallic ring. Use it as a barrel rattle. Vary wood pitch for crates, fences and logs. Reserve the crash for metal. |
| ignition, cutoff | Rocket start and run-down. Reduce the sharp attack level and lower the start pitch. |
| coin, gift, star, bells | Keep short transients and add timed notes. A short bell excerpt confirms discovery. Use the complete peal for celebrations. |
| starter, rollers, pump | New starter one-shot, two-second belt and hydraulic loops. |
| powder, rustle, stone, thud, bounce, call | New filtered noise, resonant impacts and a pitched call. The mixer selects layers by contact identity, normal velocity and direction. |

The mixer targets 0.145 RMS with a maximum gain of 3 before applying layer volume. The 28 recorded loops overlap the opening 40 ms with the end of the buffer and resume at 40 ms. The two generated loops start at zero. One-shot layers have a shared 18-source cap. Live loops and short musical oscillator cues are separate. The original melodies and the music, effects and mute controls remain independent.

Use `npm run audio` for browser decoding, level and seam checks. Use `npm run mix` for a 12-second offline Web Audio render with music disabled, including a one-second muted tail. The comparison uses the same timed controls and event list for both versions. It is an isolated mix test, not a microphone recording.
