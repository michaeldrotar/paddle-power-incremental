# Paddle Power Incremental

A local browser incremental about awakening through a shared rally. A faintly glowing ball finds a barely conscious paddle. Each return leaves more energy, light, and strength, until two presences can sustain a power source together.

## Run

Requires Node.js 22.18+ and npm.

```sh
npm install
npm run dev
```

[Play at localhost:5171](http://localhost:5171). Vite uses strict port 5171. Graphics, audio, simulation, and saves are local, with no external assets or services.

## Keyboard and optional pointer controls

The whole game works with a keyboard. Shortcut prompts appear when using it; pointer or touch input hides those prompts. Keyboard input can always take over again.

| Key | Action |
| --- | --- |
| Enter | Begin or continue from the title; continue story; birth a new orb after an automated miss; activate a focused choice |
| ↑ / ↓ or W / S | Move the paddle |
| ← / → | Move the paddle on the upright phone court |
| Esc | Pause, resume, or go back; birth a new orb from the upgrades |
| Space | Pause during play; continue a story beat |
| Arrow keys on the upgrades | Move between parts on the schematic |
| E | Cool the paddle, once discovered |
| A | Toggle the paddle assistant, once discovered |
| C | Toggle the shared circuit; link a court while in improvements |
| ↑ / ↓, Tab, Enter | Navigate and activate menu, improvement, and simulator controls |
| S / J / O / D / L in the menu | Sound / journal / replay opening / Dev mode / simulator |
| R / W / X / D in the simulator | Run / watch opening / cancel / download report |
| 1 / 2 / 3 in the Dev menu | First Contact / First Automation / Running Circuit |
| R in a playtest scenario | Restart the scenario |
| B in a sandbox | Return to the saved career |

The mouse and touch are optional: deliberately move or press on the court to control the paddle, and click or tap any choice. On portrait screens the court stands upright with your paddle at the bottom, so dragging sideways moves it. Keyboard release holds position. A new rally preserves the selected control mode. Held movement keys take priority over pointer movement. Manual movement switches off the single-ball assistant; while it plays, only a press or drag on the court takes over.

## Awakening and the shared rally

The opening starts with a flicker of awareness, then something approaching through the dark. The first contact awakens movement at 7 pixels per second, and a brief gesture shows how to move until you do. Twelve successful contacts gradually build speed, light, and a distinct story, taking under three minutes of reliable returns in the director simulation. The opening is story alone: it banks no energy and keeps no score. Misses get varied narration and retry the same reachable task. Heat develops later as journeys grow. The full route of the ball becomes visible before the partner emerges.

The same outgoing ball carries the opening into the first real rally. By hand it plays like Pong: where the orb meets your paddle sets its angle, within a small random spread, and moving at contact tilts the return and curves it the way you move. The partner aims its returns toward the far half of the court. Each of your returns banks a little energy and lasting growth in your paddle's speed and thermal efficiency. Every return by hand quickens the orb, so points stay short. Sending the orb past the partner scores a point and pays a bonus that grows with the length of the volley. A miss scores for the partner and pays nothing. Either way the orb visibly slips past the paddle and fades before the point settles. Everything already gathered stays. A stopped drive can still return a ball that reaches it, and serves grow quicker with shared experience.

After the opening, the story speaks only when play changes phase: the first point, won or lost, tells how the orb's light went out and that another can be born; buying the **Paddle assistant** opens the shared rhythm as you leave the upgrades; closing the circuit wakes the room. Between those, new upgrades unlock silently as you play points and buy. Tips appear once per session and fade on their own. From the first point on, every point played by hand ends at the upgrades: the court pauses on the machine schematic until you choose **Birth a new orb**. Every upgrade is a part wired out from your paddle at the centre, and a part can be built only once the part it wires to has a level. Parts the next phase opens appear as dashed blueprints that say what opens them. Labels mark the regions for **The orb**, **The court**, and **Your partner**; the rest belong to your paddle. Point at, focus, or tap a part to see its current and next effect beside the board, then click it again, press Enter, or choose **Build**. Parts you can afford pulse, and a new part you can build now is lit solid. **Cooling fins** and **Quicker orb** come first. Keyboard focus stays usable after purchases.

## Warmth and foresight

Movement generates heat, shown only by each paddle's color: pale when cool, yellow past half capacity, red near shutdown. Warmth increases speed and accelerates further heat generation; at capacity, the drive stops until heat falls below 40%. The paddle remains solid while venting. Standing still produces no movement heat and cools four times as quickly as moving, after a short delay. Bursts and early positioning save heat.

- **Cooling fins:** shed heat faster.
- **Low-friction bearings:** generate less heat per pixel traveled.
- **Heat reservoir:** hold more warmth before shutdown.
- **Efficient drive:** move 8% faster and generate 3% less heat per pixel.
- **Longer paddle:** cover more of the court with less travel.

The partner obeys the same heat rules and grows only through what you buy for it. Its upgrades open with the assistant: **Partner's drive**, **Partner's paddle**, **Partner's cooling**, and **Partner's foresight**. By hand, a stronger partner is harder to score against; once rallies are shared, it keeps up with quicker orbs.

- **Quicker orb:** every new orb flies 8% faster, harder for both paddles to reach, and every exchange comes sooner.
- **Brighter orb:** every return and point carries 12% more energy.

**Landing guide** begins with a broad landing band. Six levels narrow uncertainty from ±90 px to the exact current path. **One-bounce forecast** costs 650 e and extends the guide through one wall reflection. **Two-bounce forecast** costs 4,800 e and extends it through two. Forecasts follow the same curved flight as the real ball.

**Resonant returns** add 8% return energy per level and strengthen the curve; by hand the curve follows your paddle's motion. Better foresight helps maintain those paths. **Aim sight** draws the paths your return can take as the orb nears your paddle, and each level narrows its spread. **Cool / E** removes a quarter of the player's heat capacity and recharges over 24 active seconds.

## Lights on the court

**The court** upgrades place lights between the paddles. Each kind has its own colour and glyph, appears once at a time, and comes back somewhere new a few seconds after the orb passes through it. Every level makes a light stronger and return sooner. **Glimmer** is offered a few points into play by hand, alongside **Aim sight**, and the other lights are wired out from it.

- **Glimmer:** a burst of energy, bigger in long volleys. By hand it pays only when you sent the orb through it.
- **Frost:** whoever sent the orb through it sheds heat at once.
- **Gust:** the orb speeds up.
- **Drift:** the orb slows down.
- **Eddy:** the orb bends away from whoever must catch it.
- **Mirror:** the orb turns back toward whoever sent it, at the same angle.
- **Prism:** the orb splits. Every orb plays the same: it sets off lights, can split again, quickens the volley with each return, and scores its own point when it gets past a paddle. The volley ends when the last orb is gone.

Once the paddle plays itself, **Assistant's aim** looks for returns through lights, including bank shots off the walls. It picks a route the partner can reach and higher levels allow it to send the partner farther for a light.

## Automation and expansion

The **Paddle assistant** follows the researched guide with the player's physical speed and heat limits, and takes over as soon as it is bought. Further levels take shorter steps, recenter while cool, reduce unnecessary corrections, and coast automatically. While the paddle plays itself, the upgrades stay open beside the court and the HUD shows energy per minute, so play becomes choosing what makes the rhythm more efficient. Once the paddle plays itself the rally is shared: points stop paying, and every return from either paddle pays more the longer the volley runs, so a quick orb and a partner that keeps up earn the most. A missed orb is reborn on its own after three seconds. Manual input takes over and closes the upgrades; **A** switches the assistant back on.

Shared returns also build connection. Gather connection and energy to **Link another court**, retaining training. With a linked court, **Brighter orb**, and sufficient cooling, bearings, and reservoir upgrades, **Close the circuit** turns three balls into an automated shared generator. Both paddles use the player's machinery. The circuit keeps three orbs in play: a missed one re-serves, while extra orbs from a prism slip away; generation keeps building energy and connection for further expansion. Circuit toggling switches between a single-ball rally and the automated three-ball installation.

## Menus, saves, and developer tools

Opening, play, narration, pause menu, improvements, journal, and simulator are explicit game states. The full-screen pause menu and submenus stop the court. Resume continues at the same position. **Replay opening** is isolated from the career; **Return to career** restores it. Existing capital, training, completed introductions, and court expansion progress are retained when loading saves.

Careers save every three real seconds, on purchases, and on leaving. Reload retains progression and starts a fresh rally. Play continues when the window loses focus; held keys are released. Enabled automation or a shared circuit can catch up the same simulation when returning to a background tab, up to eight hours. Closing the page grants no offline credit.

**Dev mode on** is enabled by default and labeled on the title, court, and menu. Its toggle persists separately from career progress. **Simulator** runs rapid seeded campaigns and offers checkpoints watched at 1×, 10×, or 100×. The director chooses upgrades, reads trajectories exactly, manages heat, and links courts while obeying physical movement limits. Rapid and watched runs use identical fixed steps. Reports can be downloaded; career and sandbox saves stay isolated. Automatic narration acknowledgment means reported timings measure active play.

The Dev menu also opens three repeatable playtests. **First Contact** starts just before the first orb reaches the paddle. **First Automation** starts with the assistant on, Glimmer built, and 1,200 energy to spend. **Running Circuit** opens with three orbs and both paddles generating energy. **Restart scenario** restores the starting setup. **Return to career** resumes the career from where you opened the menu. Reloading during a playtest takes you back to the career title screen.

In **First Automation**, choose **Steady rally** or **Bank through lights** in the workshop. Either choice spends 1,200 energy and starts a fresh run from the same court. Compare the energy earned, peak heat and misses after 90 seconds. Gold dashes show an upcoming wall bounce. **Restart scenario** repeats the selected build.

**Quick reset** immediately erases the Rally career, stops any simulation, and returns to the opening without confirmation. It works from the director and story preview too. Select it deliberately with the pointer or menu navigation; there is no global reset letter key.

## Verify and measure

```sh
npm run build
npm test
npm run test:pacing
npm run simulate -- 24 adaptive 21413
```

Simulation accepts hours up to 168, an `adaptive`, `balanced`, or `greedy` buyer, and an integer seed. Reports and [summary.json](simulation-results/summary.json) are written to `simulation-results/`. Four 24-hour benchmark campaigns check gradual awakening, shared generation, varied partner rhythms, continued upgrades, and late court expansion. Director timings are not human playtest timings.

Behavioral tests cover input switching, gradual story and movement, retained charge, full ball visibility before partner reveal, continuous handoff, an opening that banks nothing, Pong angles, aim spread and motion curve by hand, point payouts by hand, each light's effect, split orbs that each score and end the volley only with the last, the assistant's aim, shared volley payouts once automated, partner growth only from your purchases, cooperative placement, no miss payout, overheat collisions, upgrades, the schematic's wiring and blueprints, forecasts, automation, save migration, and deterministic replay. Browser checks cover keyboard-only start, improvements, menus and developer tools, adaptive shortcut prompts, phone layout, story states, the upgrades between points, purchases, sandbox isolation, and instant reset.

```sh
PLAYWRIGHT_BROWSERS_PATH=0 npx playwright install chromium
PLAYWRIGHT_BROWSERS_PATH=0 npm run test:browser
```

An installed Chromium executable can be supplied through `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Browser tests reuse the server on strict port 5171.
