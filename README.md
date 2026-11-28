# SIX IDIOTS: A NORMAL DAY

A 3D low-poly comedy adventure about six friends: **Nasr, Feras, Diablo, Ablenkeno, 7at7ot, bad**.
Egyptian Arabic dialogue, one shared city, switch between all six at any time.

## Run it

```bash
npm install
npm run dev        # open the printed http://localhost:5173 link
```

```bash
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Camera (click the game first) |
| Shift | Run |
| Space | Jump |
| E | Interact / next line |
| F (or 1-6) | Switch character |
| 1-3 | Pick a dialogue choice |
| Wheel | Zoom |
| Esc | Pause |
| H | Controls screen |

## Tech

Vite + TypeScript + Three.js. No physics engine: the game only needs gravity, jumping and box
collisions, which `World.resolve` does in ~30 lines. Sounds and music are synthesized with Web
Audio, so there are no audio files to download yet. Arabic text is drawn by the browser (DOM for
subtitles, canvas for signs) with the self-hosted Cairo font, so letters join and run right-to-left.

```
src/core        Game loop, wiring, game flow
src/input       Keyboard/mouse (uses key codes, so it works on an Arabic keyboard layout)
src/camera      Third-person orbit camera with collision
src/characters  The six IDs, placeholder models + procedural animation, status meters
src/world       City layout, colliders, signs
src/npc         NPCs (ahwa owner, kiosk owner, passersby)
src/interaction "Press E" system
src/missions    Story missions (Prologue so far)
src/dialogue    RTL subtitle system + all Egyptian Arabic scripts
src/ui          Menus, HUD, switcher
src/audio       Named sound effects + music loop (swap any entry for a file later)
src/save        localStorage save/load + settings
src/missions    Prologue + WarehouseMission (Nasr's rack install)
src/minigames   (next stages)
```

## Character reference photos

Put them in `public/assets/references/characters/` named `nasr-reference`, `feras-reference`, etc.
That folder is git-ignored and stripped from production builds, so the photos are never committed
or published.

## Status

- [x] Stage 1: project setup
- [x] Stage 2: playable prototype + Prologue mission ("get all six to the ahwa")
- [x] Stage 3: Nasr's warehouse mission (enter the warehouse as Nasr after the prologue)
- [x] Stage 4a: chibi models for all six friends, built from their reference photos (`/preview.html?char=Nasr`, `?lineup`)
- [ ] Stage 4b: the other five friends' locations and gameplay
- [ ] Stage 5: connected story
- [ ] Stage 6: polish

The old 911 dispatcher prototype is kept in `legacy/911-dispatch.html`.
