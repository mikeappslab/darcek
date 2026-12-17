# Jurko zachraňuje Vianoce · Jurko Saves Christmas

Open **Jurko.html** in a browser with WebGL 2 for the standalone gift. The game also runs as a static website. For phones and tablets, use the hosted page in landscape orientation. Test in a fresh browser profile if you want to leave the surprise untouched.

## How to play

**Hrať / Play** opens the eight stages. Select a route, open the tractor button to customize your ride, then choose **Štart / Start**. The first stage begins with Little Rusty. The clock starts on your first pedal input. Cross the checkered finish gate to unlock the next stage. A score threshold is never required.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Accelerate | W or ↑ | Green ▲ |
| Brake, then reverse | S or ↓ | Red ▼ |
| Steer | A and D or ← and → | Left pair of arrows |
| Brake without reversing | Space | Release red ▼ at a stop |
| Lights | L | Sun button |
| Pause | Esc | Pause button |
| Restart | R | Pause then Restart |
| Horn | H | Keyboard only |

Brake before a bend. Ice lets you slide sideways, and deep snow slows the tractor. Watch for bridge edges, rolling snowballs and logs. A small bump costs condition. A wreck, rollover, fall or sustained wheelspin against a barrier ends the attempt. Reverse away from an obstruction before the tractor gets stuck. Restarts always begin at the start line.

The garage sells four tractors including the free starter, eight permanent upgrades shared across the fleet and optional cosmetics. The arrows below the preview browse vehicles. Select or buy the one you want. The parts tab shows each upgrade's effect.

A finish pays 60 coins plus 16 for each rating star, 3 per coin, 15 per present and 20 per collectible star. Improve your score by collecting items, finishing faster and avoiding damage. One rating star is guaranteed on completion. Keep 60% condition or collect two presents for a second star. A high score with over 40% condition can add a third. Replaying a stage pays again and keeps the best score, star rating, present count and fastest time independently.

Slovak is the default. Use SK / EN on the title screen or in paused settings. The low graphics option reduces shadows, resolution and snowfall. It is the default for touch devices.

## Saves

The game uses browser local storage under `jurko-rally`. It reads `jurko1` from the earlier game once when no rally save exists. Coins, earned tractors, cosmetics and preferences carry over. The earlier save stays intact. The new tracks start at stage one. A run in progress is never saved. Saves are local to the browser profile and origin. Standalone file storage varies by browser and file path.

## Hosting on GitHub Pages

1. Create a GitHub repository and select **Settings → Pages → Build and deployment → Source → GitHub Actions**.
2. Push the source folder including the hidden `.github/workflows/pages.yml` to the repository's `main` branch. The generated site, dependencies and standalone HTML are ignored.
3. Open **Actions → Deploy game** for the public game link. The deployment uploads only `dist`. Asset paths are relative to the project URL.
4. Test the link in a fresh profile before gifting. The title, first name, stylized likeness and dedication are visible to visitors. No photograph is required or included.

## Development

Use Node 24 or 25. Run `npm ci`, then `npm run dev`. Edit the bilingual dedication and stage descriptions in `content.ts`. Run `npm run build` for the type-checked site and `npm run offline` to regenerate the single-file game after changes.

- `npm test` simulates all eight drives at 60 physics steps per second and checks controls, upgrades, collisions, course limits and scores.
- Install browser test binaries with `npx playwright install chromium`. With Vite at http://127.0.0.1:5173, run `npm run browser` and `npm run browser -- chromium --touch` for controls, garage, save migration and restarts. Set URL to test a built or standalone copy.
- `npm run campaign` uses the development server and a test-only script injection. It drives the same simulation through all eight rendered stages, checks a failure and retry, and verifies the finale and records without real-time waiting for each kilometer.
