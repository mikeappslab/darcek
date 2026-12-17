# Jurko Saves Christmas · The Mystery of the Christmas Star

Open **Jurko.html** in a browser with WebGL 2 for the standalone gift. The game also runs as a static website. For phones and tablets, use the hosted page in landscape orientation. Test in a fresh browser profile if you want to leave the surprise untouched.

## How to play

**Hrať / Play** opens the journey map. Choose Easy, Normal or Hard before starting. Normal is selected by default. Choose a numbered destination, use the tractor button to customize your ride, then choose **Štart / Start**. The first stage begins with a 42-second story. Use Skip, Escape or Space to take control immediately. Use Story on the map to replay the opening and start at the village.

The clock starts when you press the accelerator, reverse or fire the rockets. Follow clues through 16 stages in four chapters. Allow about half an hour of driving on the main roads, plus time for the story, shopping and retries. Crossing the finish gate unlocks the next stage regardless of time or score. The last rescue leads to a Christmas card.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Accelerate | W or ↑ | Green ▲ |
| Brake, then reverse | S or ↓ | Red ▼ |
| Steer | A and D or ← and → | Left pair of arrows |
| Brake without reversing | Space | Release red ▼ at a stop |
| Fire equipped rockets | Shift | Rocket button |
| Watch a long jump again | V when offered | Replay button |
| Lights | L | Sun button |
| Pause | Esc | Pause button |
| Restart | R | Pause then Restart |
| Horn | H | Keyboard only |

### On the trail

- Brake **before** a bend, then steer gently. Steering at speed on ice can send you into a long slide. The surface indicator shows the gradient. Keep the throttle down for low gear on a steep climb. Watch for fog, snow squalls and the train crossing.
- Steer freely at each fork. You can change your mind while the roads are joined, stop, or reverse to take the other trail. Steering assistance switches off around junctions, including on Easy. Green follows the main route. Red takes the shorter route with a golden bell, different obstacles and a tighter trail. Either route reaches the finish. All main routes are playable with Little Rusty and no upgrades.
- Line up straight for ramps. The speed shown in the warning is a takeoff target in km/h. The optional 32 m, 35 m and 37 m gaps on stages 4, 9 and 15 are designed for a rocket-assisted run. Follow the green speed cue and aim between the mint markers to earn 125 precision points. For jumps of 11 m or longer you can watch a slow-motion replay. The replay includes the run-up and suspension recovery. The clock pauses during replay. Reduced motion and time trials disable replays.
- On Easy and Normal a missed jump or fall returns you to a checkpoint with a 2 or 4 second penalty. Wrecking the tractor or getting stuck costs 3 or 6 seconds. On Hard, any of these ends the attempt. A manual restart always goes back to the start line.

### Garage and rewards

Choose among six tractors, eight permanent upgrades, cosmetic parts and six removable attachments. A light or heavy plough helps push through snowmen and snow walls. The protective bumper uses the same front mount. Dual rear wheels improve grip and expedition lights improve visibility. Rockets cost 260 coins, add 55% to top speed and 80% to engine power for five seconds, then need 20 seconds to recharge. Braking cancels the boost.

Each stage offers a separate cash challenge worth 30, 45, 60 or 75 coins depending on the chapter. The map shows the task and the dashboard tracks it. Complete the stage to bank the bonus once per attempt. Repairs never erase damage history.

Coins, presents, stars and a star fragment increase the payout when you finish. Repairs restore condition. Fuel shortens the rocket cooldown or gives coins if no rockets are equipped. A finish earns one rating star, with an extra star for the stage objective and another for reaching the score target. Replays pay again. Find all 16 bells for Starlight paint. Completing the adventure unlocks time trials with separate best times and no coin rewards.

Slovak is the default. Use SK / EN on the title screen or in paused settings. The low graphics option reduces shadows, resolution and snowfall. It is the default for touch devices. Settings include reduced motion, music volume and effects volume.

## Saves

The game uses browser local storage under `jurko-rally`. The current save version is 4. Version 3 boards and time trials are archived under `previousRoutes` while the 16-stage progress, bells and wallet carry forward. Earlier rally results appear under Previous tracks. The old eight-stage progress count doubles to preserve the same share of unlocked stages. A copy of the previous boards, time trials and bell list is retained in the save. Coins, garage, equipment, cosmetics, unlocked stages and preferences carry over. The original `jurko1` save is still read if no rally save exists. Rebuilt stage scores and times are separated by difficulty. Coins, purchases, story fragments, achievements and bells are shared. Runs in progress are never saved. Saves are local to the browser profile and origin. Standalone file storage varies by browser and file path.

## Hosting on GitHub Pages

Select **Settings → Pages → Build and deployment → Source → GitHub Actions**. The workflow in `.github/workflows/pages.yml` runs tests and builds on pushes to `main`. It uploads only `dist`. Asset paths are relative to the project URL. Check **Actions → Deploy game** for the public game link.

The title, first name, stylized likeness and dedication are visible to visitors. No photograph is required or included.

## Development

Use Node 24.2+ or 25. Run `npm ci`, then `npm run dev`. Edit vehicle stats, parts, stage themes and the bilingual dedication in `content.ts`. Stage lengths, objectives and clues are in `journey.ts`. Each stage has its own bends, gradient controls, bypass, surface patches and jump stations in `routes.ts`. The two road paths, checkpoints, simulation, scoring and cash challenge checks live in `rally.ts`. Run `npm run build` for the type-checked site and `npm run offline` to regenerate the single-file game after changes.

- `npm test` checks 720 jump scenarios, manual route changes and 16 complete drives at 60 physics steps per second and checks controls, upgrades, collisions, course limits and scores. It also earns all 16 cash bonuses, tests payout and repair rules, and measures braking and hill restarts.
- `npm run terrain` checks both routes with scenery collisions and compares the visible surface with tyre contact heights at each fork and merge. With Vite running, `npm run ride` records side and chase frames plus junction views under the system temporary directory.
- `npm run matrix` drives all 288 stage, difficulty and tractor combinations twice, once on each route. Only the three long-gap shortcuts equip the booster. The test driver aims for moderate speeds. Its timings are estimates, not measured player sessions.
- Install browser test binaries with `npx playwright install chromium`. With Vite at http://127.0.0.1:5173, run `npm run browser` and `npm run browser -- chromium --touch` for controls, garage, save migration and restarts. Set URL to test a built or standalone copy.
- `npm run campaign` injects a test driver into the development browser only. It simulates all 16 stages with scenery collisions, checks recovery and a manual restart, and verifies the finale and records.
- `npm run cinema` and `npm run tour` use the development server and sample the cinematic timeline and stage events. They capture frames under /tmp. The tour also verifies legacy record migration and separate time-trial results.
- `npm run mountain` checks the garage spin, accessories and reduced motion, then captures Slovak menus and mountain views under /tmp.


## Sound bank

The 40 ElevenLabs effects in `audio/` ship with both builds. The player never needs a key or a network connection for the standalone game. Engine loops crossfade with RPM, throttle, gear, load and slip. The seven road beds fade out in flight. Christmas music remains synthesized.

The optional local tool reads `scripts/sounds.csv` and uses `ELEVENLABS_API_KEY` from the process environment or the sibling Spanish project's private local configuration. Only generation uses account credits. Keep secrets outside this project. The tool skips existing files, retries transient failures and replaces a clip only after receiving audio.

- `python3 scripts/sounds.py --dry-run --overwrite` previews the complete list without making requests.
- `python3 scripts/sounds.py --only 0-idle snow` generates missing selections. Add `--overwrite` to replace an existing sound or `--limit 1` for one clip.
- `npm run audio` decodes every clip in Chromium and checks duration, signal level and clipping. The browser smoke tests also check game audio initialization.
