# SIX IDIOTS: A NORMAL DAY

A 3D chibi comedy adventure about the gang: نصر، فراس، ديابلو، ابلنيكينو، حتحوت، باد، عباسي، عمرو خالد، سلافيو، عبدو، مؤمن
(code IDs: Nasr, Feras, Diablo, Ablenkeno, 7at7ot, bad, Abbasi, AmrKhaled, Slavio, Abdo, Moamen).
Egyptian Arabic dialogue, one shared city, switch between all eleven at any time (F, or 1-9 / 0 / -).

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
- [x] Stage 2: playable prototype + Prologue ("get all six to the ahwa")
- [x] Stage 3: Nasr's warehouse mission
- [x] Stage 4: chibi models for all six (from reference photos) + every friend's mission
- [x] Stage 5: connected story: a short group chat opens the day ("we meet at the ahwa tonight"),
      then each friend does their mission and walks to the ahwa; the day turns to evening as missions
      finish, and when all 11 are there it's night and the epilogue reacts to your choices
- [ ] Stage 6: polish (sound per location, more side content, mobile/touch)

## The missions

| Friend | Where | What you do |
| --- | --- | --- |
| Nasr | Warehouse | Measure, carry uprights, install beams against the clock, survive "move it one centimetre" |
| Feras | Base (fictional) | Make the lineup, sweep the yard, text "tamam" on the keypad phone while the sergeant isn't looking |
| Diablo | University | Find the lost lecture notes, then the exam (peek at your neighbour, don't get caught) |
| bad | Home studio | Build the ad timeline from the brief, handle the "bigger AND smaller logo" call, survive the export |
| 7at7ot | The streets | Kiosk run for the gang while replying to his girlfriend's messages (1/2/3) before she hangs up |
| Ablenkeno | Cinema | Tickets, Pepsi, stay quiet through the film… and get kicked out anyway. Don't ask why. |
| Slavio | Microbus from Tanta (starts right after the opening chat) | Greet people out of the window, dance for the patrol car, arrive at the ahwa |
| Abdo | التجمع pharmacy | Deliveries on the electric motorbike; swap batteries before it dies (it will) |
| Abbasi | Pitch + home | A real match (dribble, shoot, beat the keeper), then FIFA penalties vs. Mindy daydreams |
| Amr Khaled | His room | Film a "Behind the Injury" TikTok with Nasr as the patient; he is NOT a masseur |
| Moamen | His flat + bad's | Design a poster while Zaatar sits on the keyboard, chase Zaatar, get tutored by bad |

Also in town: حلب الشهباء and طأطأ (restaurants), دخان (7at7ot's bench), عم طارق's kiosk, أبو ملك's ahwa.

## Desktop app (Windows)

`npm run dist:win` builds `release/Six-Idiots-Portable-<version>.exe`; GitHub Actions builds the
installer + portable exe on every push and publishes them on the `desktop-latest` release.

The old 911 dispatcher prototype is kept in `legacy/911-dispatch.html`.
