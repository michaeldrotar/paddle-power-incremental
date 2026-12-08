# Pong: Hostile Takeover

A local canvas incremental: play Pong, automate the rally, engineer an enclosed power plant, then grow it into a three-court network and acquire an orbital flagship. The first loop targets 10–15 minutes, with funded shortcuts for reviewing each phase immediately.

## Run

Requires Node.js 22.18+ and npm.

```sh
npm install
npm run dev
```

Play at [http://localhost:5171](http://localhost:5171). Vite requires strict port 5171. Graphics and sound are procedural; the game uses no external assets or services.

## Play

- Start the rally. Move with **W/S**, **↑/↓**, pointer, or touch. On portrait screens the court stands upright: drag sideways or use **A/D**, **←/→**. **Space** or **Esc** pauses and opens the menu; **R** re-serves the flagship without clearing heat, stored charge, or pulse cooldown. Losing window focus pauses operations. Sound is optional.
- The HUD shows energy, income, and the next objective. Tap the objective to jump to where it is bought. **Acquire**, **Plant**, and **Grid** tabs sit beside the court on landscape screens and open as a bottom sheet on phones; Plant and Grid unlock with the hostile takeover.
- Earn energy from paddle returns. Buy size, spin, and extra balls. Hire the machine for **85 e**, then acquire both sides for **240 e**. Safety rails preserve missed balls but pay only **1 e** and add heat.
- Improve automation with two predictive-controller levels. The first predicts reflected trajectories and moves paddles faster; the second also aims shots through the module bank. These upgrades apply to every court.
- After automation, **E / Rally pulse** aligns flagship shots, cools 45% heat, cashes stored charge, and boosts returns for five seconds. It has a 16-second cooldown. **Take control** restores pointer/keyboard paddle control; manual returns earn ×1.5. Return to automation whenever desired.
- In the **Plant** tab, tap a flagship routing slot to cycle modules. **Batteries** straighten trajectories and store crossing energy for a six-second discharge. **Accelerators** add lateral speed and heat. **Splitters** create temporary ten-second balls, with six total balls per court. **Coolers** calm trajectories and remove heat. Modules activate once per crossing.
- Set flagship intensity for baseline, ×1.8, or ×2.6 yield. Hot operation can trip the installation, slowing balls and venting half its stored charge. Watch live heat, rescues, trips, output, and next-objective progress.
- In the **Grid** tab, build two annexes for **2,400 e** and **6,500 e**. Each visibly simulates its own Pong rally and contributes the same energy currency. Switch each annex freely between **steady** (two batteries and a cooler, plus 2%/s flagship cooling) and **surge** (accelerator, splitter, battery, plus 20% flagship battery yield). Effects stack. Controller upgrades benefit the entire network.
- With two annexes, acquire the orbital flagship for **24,000 e**. Annexes keep running beneath its moon rallies. At **12,000 e**, liquidate the network and choose your next charter: **Gravity** bends shots and doubles battery charge; **Elastic** speeds wall rebounds and halves the pulse cooldown. Both persist across reloads and grant ×1.5 energy income. Each reincorporation replaces the active charter.
- **Demo shortcuts** in the menu (or on the title screen) offer a funded rally, power plant, full grid, and orbit. They modify the saved run and preserve its physics charter.

Progress saves locally every two active seconds, on purchases, and when leaving. Reload preserves capital, upgrades, routing, annex builds, and charter, then starts fresh rallies. Existing saves are migrated automatically. There is no offline income. **Reset save** in the menu asks for confirmation before clearing progression.

## Verify

```sh
npm test
npm run build
```

Behavioral tests cover purchasing and expansion gates, save migration, prestige choices, predictive aiming, lateral-motion recovery, safety-rail payouts, complementary module crossings, heat, active interventions, and sustained court income. Browser tests cover controls, purchases, annex configuration, live income, persistence, reset, both prestige paths, and mobile layout.

```sh
PLAYWRIGHT_BROWSERS_PATH=0 npx playwright install chromium
PLAYWRIGHT_BROWSERS_PATH=0 npm run test:browser
```

The browser runner reuses the server on port 5171. An existing Chromium binary can be supplied with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

For manual review, play the initial rally through automation, compare rail rescues before and after a controller upgrade, then pulse a hot plant. Use **Full grid** to switch annex roles and compare flagship cooling against battery yield. Try cooler/battery routing versus accelerator/splitter routing. Use **Orbit** to choose a charter, reload, and check its new-loop behavior. On a portrait phone, check the upright court and the bottom-sheet tabs.
