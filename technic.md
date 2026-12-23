# Happy Happy Christmas Time: technical design

How the game is built. Rules and numbers come from [mechanics.md](mechanics.md), looks from [style.md](style.md).

## 1. Choices

| Area | Choice | Why |
|---|---|---|
| Language | TypeScript, strict mode | Many item and building types; mistakes show up while coding |
| Build tool | Vite | Fast start, output is plain static files |
| Graphics | Canvas 2D | About 1,000 tiles and 20 characters is a light load, and hand-drawn lines are easy to make |
| Interface | HTML and CSS over the canvas | Sharp text, accessible buttons, easy scaling |
| Art | Drawn by code at load time | No image files to produce; the crayon look stays consistent |
| Sound | Web Audio: synthesised effects, recorded songs | Effects need no files, songs are streamed while they play |
| Tests | Vitest, plus Playwright for a browser smoke test | The simulation can be tested without a browser |
| Saving | localStorage | No server or accounts |

No runtime libraries. If Canvas 2D misses the performance budget in section 10, only `render/` needs replacing, for example with PixiJS.

Supported: the two latest versions of Chrome, Edge, Firefox and Safari. Desktop first, tablets and phones second, upright or sideways, from 320 pixels wide.

## 2. Main principle: simulation and drawing are separate

```
input ──► commands ──► simulation (20 steps/s) ──► state ──► drawing (60 fps)
                             │                                    interface
                             └──► events ──► sound, effects
```

- The **simulation** knows nothing about the screen, sound or real time.
- **Drawing** only reads the state and never changes it.
- The player affects the game only through **commands**. The simulated player in the tests uses the same commands.

This makes it possible to run a five-minute year in a fraction of a second in tests, which the balancing depends on. Skipping to 24.12 uses the same thing: the game takes up to 60 steps per frame, so a whole year passes in about 5 s and nothing is left out.

## 3. Files

```
index.html
style-test.html         page for judging the drawings, not in the finished build
src/
  main.ts              startup, camera, frame loop
  game.ts              ties real time to the simulation
  mood.ts              how much of a nightmare it is, and what that does to colours
  data/
    items.ts           items
    buildings.ts       costs, recipes, times
    toys.ts            blueprints
    years.ts           the world, the tutorial, and what each year brings on both difficulties
    maps.ts            draws maps from short plans, and clears the fog year by year
    tuning.ts          speeds, limits, other constants
    strings.ts         all visible text
  sim/
    state.ts           state types, new game
    calendar.ts        year, date and stars, all worked out from the clock
    village.ts         Christmas Eve, New Year, and packing a village for the save
    step.ts            one simulation step
    commands.ts        command validation and execution
    elves.ts           elf state machine
    stock.ts           what fits where, reservations
    factories.ts       production
    flow.ts            pathfinding
    hazards.ts         nightmares, storms, late letter
    dread.ts           where it is dark: how the nightmare spreads and heals
    result.ts          how the wish list stands
    rng.ts             seeded random numbers
  render/
    iso.ts             coordinate conversion
    scene.ts           draw order, camera
    ground.ts          the clear ground
    fog.ts             the snow fog around it
    dark.ts            the soft edge between the ordinary world and the nightmare
    flight.ts          the flight around the world, takeoff and landing
    crayon.ts          hand-drawn line and fill
    sprites/           elf, santa, buildings, nature, items, haunt (eyes, teeth, dead trees, the nightmare)
    effects.ts         snow, smoke, sparkles
  ui/                  hud (bars, cards, calendar), post (New Year letter, Christmas postcard), screens (title, choice, first letter, pause), hints
  audio/               music, sounds
  input/               mouse, touch, keyboard → commands
  save.ts
tests/
  sim/                 rule tests and random play
  bot/                 simulated player and balance report
  smoke/               browser test
```

`sim/` must not import from `render/`, `ui/` or `audio/`. A test enforces this.

## 4. Data

Gameplay numbers live only in `src/data/`, copied from mechanics.md. When a number changes, both change in the same commit.

```ts
type ItemId =
  | 'wood' | 'ore' | 'wool' | 'berry' | 'gloom'
  | 'plank' | 'tin' | 'cloth' | 'paint' | 'cog' | 'dread'
  | 'top' | 'teddy' | 'train' | 'musicbox' | 'robot' | 'spider' | 'doll' | 'jack' | 'heart';

interface Recipe { in: Partial<Record<ItemId, number>>; out: ItemId; seconds: number }

interface Plan {               // what one year brings
  elves: number;
  minimums: Partial<Record<ItemId, number>>;
  total: number;
  buildings: BuildingId[];     // that can be built
  map: string[];               // one character per tile
  seed: number;
  wood?: number;               // in the storehouse at the start, if not 14
  storms?: number[];           // when blizzards begin, in seconds since New Year
  mares?: number[];            // when nightmares set out, in seconds
  letter?: number;             // when the late letter comes, in seconds
  toys?: ToyId[];              // what workshops can make, if not just the wish letter
}
```

`yearPlan(road, year)` gives the plan of any year. Years 1–9 are written by hand, and later ones are made by `later` from the ninth: `GROWTH` times more elf time every year. In the code Casual is still called `christmas`. Its years are made from the nightmare ones: same map and seed, but own goals, 2 more elves, and no gloom, kettle or nightmares.

Every year is played on one map, `WORLD`. `unfold` turns it into one map for each of the first nine years, in which everything that has not opened yet is fog. A grove always opens whole. `toys` grows every year, because the village keeps what it has learned.

`drawMap` in `data/maps.ts` makes each map from a short plan: size, places, groves, lakes and deep snow. The result is text, one character per tile:

```
.  snow      ~  lake       :  deep snow
W  spruce    O  rock       S  sheep     B  berry bush     G  gloom puddle
?  fog
H  storehouse (top corner)              X  sleigh (top corner)
@  Santa's start
```

Map size is 18×18 in the tutorial and 58×58 in the world. The clear ground never reaches the corners, and hardly ever the edge.

**The turn of the year** is part of the simulation (`sim/village.ts`). `christmas` empties the sleigh and writes the result into `past`. `newYear` takes goals and hazards from the new plan, moves new elves in and turns opened fog into ground. Santa opens fog too: `explore` in `sim/explore.ts` runs after he has moved. Everything else goes on without a pause, and the books (`ledger`) stay balanced from year to year.

## 5. State

```ts
interface GameState {
  road?: Road;                 // the difficulty; the tutorial has none
  tick: number;                // since the first New Year, 6000 a year (300 s × 20). Never stops
  tiles: Tile[];               // terrain, tread count, occupant
  santa: { pos: Vec; path: Vec[] };
  elves: Elf[];
  buildings: Building[];       // storehouse and sleigh included
  sources: Source[];
  ribbons: Ribbon[];
  nights: number[];            // when nightmares set out, in ticks
  mares: Mare[];               // the ones that are here: position, target, how scared
  dark: Patch[];               // circles of nightmare: middle and size in tiles
  goal: Goal;                  // this year's, may change through the late letter
  filled?: number;             // when this year's list became full
  past: Past[];                // toys, wishes and stars of every Christmas so far
  rng: number;
  events: GameEvent[];         // cleared each step after being read
}

interface Building {
  id: number; kind: BuildingId; at: Vec;
  workLeft: number;            // > 0 = under construction
  input: Stock; output: Stock;
  reservedIn: Stock; reservedOut: Stock;
  recipe?: Recipe; progress: number;
  odd: Stock;                  // how many of its toys were made in the dark
  haunted: boolean;            // a nightmare sits on it
}

interface Ribbon { id: number; from: NodeRef; to: NodeRef; item: ItemId; wanted: number; served: number }

interface Elf {
  id: number; pos: Vec;
  job: { kind: 'idle' } | { kind: 'ribbon'; ribbon: number };   // the player's standing order
  task?: Haul | { kind: 'build'; site: number };                // what it is doing right now
  phase: 'idle' | 'toSource' | 'wait' | 'gather' | 'load' | 'toTarget' | 'unload' | 'toSite' | 'build';
  timer: number;
  holdIn?: Reservation; holdOut?: Reservation;
  carry?: { item: ItemId; count: number; odd?: number };
}
```

The state is plain data. It can be copied and compared, so a test can require that the same seed and commands always give the same result.

## 6. One simulation step

Always in this order:

1. Execute the player's commands.
2. Hazards: move nightmares, spread and heal the dark, start or end a storm, deliver the late letter.
3. Assign elves: ribbons towards their wanted count, then builders to sites, then helpers to other ribbons.
4. Move elves and advance their work.
5. Advance factories.
6. Update trodden tiles.
7. Check the wish list, and move the clock. At 24.12 (tick 5869 of the year): `christmas`. At New Year: `newYear`. The simulation never stops by itself.

The browser loop collects real time and runs as many 50 ms steps as needed, at most 5 per frame. When the tab is hidden the game pauses. Drawing interpolates between the two latest steps, so movement is smooth.

Calendar day: `1 + floor(tick / 6000 × 23)`, which reaches 24 exactly at the end.

### Commands

```ts
type Command =
  | { do: 'moveSanta'; dir?: Vec; to?: Vec }
  | { do: 'place'; kind: BuildingId; at: Vec }
  | { do: 'demolish'; building: number }
  | { do: 'ribbon'; from: NodeRef; to: NodeRef; item?: ItemId }
  | { do: 'ribbonElves'; ribbon: number; delta: 1 | -1 }
  | { do: 'removeRibbon'; ribbon: number }
  | { do: 'blueprint'; building: number; toy: ItemId };
```

An invalid command changes nothing and returns a reason, which the interface shows.

## 7. Elves, reservations and pathfinding

A ribbon elf's loop:

```
walk to source ─► gather / load ─► walk to destination ─► unload ─┐
      ▲                                                           │
      └───────────────────────────────────────────────────────────┘
```

**Reservations** prevent most deadlocks. An elf leaves the source only when the destination has room for its load. The room is reserved until the drop-off, and released if the ribbon is deleted or the destination is demolished.

**Helping out:** when a ribbon elf has waited 2 s, it takes one trip on another ribbon by the rules in mechanics.md section 5. The trip is stored in `task`, and `job` stays unchanged, so the elf always knows where to return. Each ribbon remembers in `served` when it last got a trip.

**Taking turns:** `enoughForOthers` in `elves.ts` compares `served` of the ribbons that leave the same building with the same item. An elf takes goods only if its ribbon is the longest unserved, or if enough is left for those before it. Ribbons whose destination has no room are skipped, so a full line never blocks the others.

**Pathfinding** uses one distance field per destination: Dijkstra from the destination outwards, weighted by terrain. Every elf going there follows the same field towards smaller values. The heap uses plain number arrays, which keeps it cheap on a 58×58 map. Fields are recalculated only when buildings change or a tile becomes a path. New paths are checked once a second.

Elves do not block one another. The drawing shifts overlapping elves slightly apart, but the simulation ignores crowding.

**Placement check:** before a building is accepted, a flood fill confirms that every building, source and the sleigh can still be reached.

## 8. Drawing

### Isometric projection

A tile is 64×32 pixels at zoom 1.

```
screenX = (x − y) × 32          x = screenX / 64 + screenY / 32
screenY = (x + y) × 16          y = screenY / 32 − screenX / 64
```

Draw order: ground → trodden paths → ribbons → shadows → objects → effects → bubbles.

Objects are sorted by the `x + y` of the centre of their footprint. This is correct because every footprint is square (1×1, 2×2 or 3×3). **A non-square building would break the sorting, so none are added.**

Clicks check characters and buildings from front to back first, then the tile underneath.

### Hand-drawn look

`crayon.ts` provides three operations: a wobbly line, a crayon fill and paper grain. The rules for each are in style.md.

- At load time each sprite is drawn to an off-screen canvas in **3 slightly different versions**.
- During play the version changes 8 times a second, so the drawing appears alive.
- Only finished images are copied during play. Lines are not redrawn every frame.
- The ground is one image of the whole world, drawn once, of which only the clear part is shown. Clearing fog therefore does not paint it again. On Nightmare there is a second one, with its other face. `Crayon` touches only the part of the sheet it draws on; without that, the whole world took 2 s instead of 0.25 s.
- The fog is two images, drawn again whenever some of it clears: a still one that covers everything beyond the clear ground, and a mist that sways over its edge. Outside them the screen has the plain colour of the fog, so there is no edge to see. The old fog fades away on top, in 4 s at New Year and 0.9 s in front of Santa.
- Sprites are made at the screen's pixel density, at most 2×.

### Mood

The rules know only where it is dark: `depthAt` in `sim/dread.ts` tells how many tiles inside the dark a place is. The drawing makes three things of it.

- **Every thing** has three looks: ordinary, at the edge (up to 1.5 tiles in), and deep inside. `inMood` sets the mood to 0, 0.5 or 1 while a sprite is drawn, and `Crayon` tints every colour by it. Colours that start with `!` stay as they are, for glowing eyes and the like. Each look is drawn once and kept.
- **Ground and fog** exist in both versions. `dark.ts` paints a small mask with soft, slowly breathing edges, cuts the dark version with it on a second canvas, and lays the result over the ordinary one.
- **The village** has a mood of its own, `mood()`: the share of its buildings that are in the dark, smoothed over a few seconds. Weather, panels and music follow it. `songFor` in `audio/songs.ts` picks the song. The limits differ on the way up and down, and a song stays for at least 8 s, so that songs do not flicker.

`warmUp()` draws the sprites little by little while the player reads, the dark looks only on Nightmare. It reads back one pixel of each, so that the painting really happens within its time slice; without that, the work piled up into 0.7 s freezes.

/style-test.html?dream=1 shows every drawing at the edge of the dark, and ?dream=2 deep inside it.

## 9. Interface, sound, saving

- **Interface:** HTML elements read the state 10 times a second and update only what changed. Bubbles above buildings are drawn on the canvas so that they follow the map.
- **Input:** Pointer Events handle mouse and touch in the same code.
- **Phones:** the last part of `ui/style.css` is the layout for windows at most 600 px wide or 500 px high. Key names and mouse advice are left out where the pointer is a finger (`byTouch` in `ui/dom.ts`, `TOUCH_HINTS` in `data/strings.ts`). Only the bars, veils and post keep clear of notches; the map fills the whole screen.
- **Sound:** starts at the player's first click, as browsers require. Volume settings for music and effects are separate, and M turns everything off. The songs are three MP3 files in `music/`, played by audio elements. The two dark ones are fetched only for Nightmare. Each goes on from where it was when it is heard again. `audio/songs.ts` knows the measured speed and first beat of each, and factory sounds are scheduled 0.35 s ahead on that beat: **a new recording needs new numbers there**.
- **Saving:** key `elfctrio.save.v1` (the game's first name, kept so that no progress is lost) with the difficulty played last, a village for each difficulty, and the settings (music, effects, calm lines). A village is the whole state at any moment, packed without its tiles, but with a map of where the fog has cleared: about 13 kB. It is stored every 10 s, on pause, at Christmas, at New Year and when the page is hidden, so at most 10 s are ever lost. The village of the last 1.1 is kept next to it (`starts`). When a Christmas is lost, `yearAgain` puts it back at once, so closing the page does not get around the game over. It carries a fingerprint of its map: changing the map makes old villages useless, and the player begins a new one. A village from when the game had levels goes on as a year (level 2 becomes year 1). A broken or missing save starts fresh instead of crashing. The tutorial is never saved.

## 10. Performance budget

Measured in year 9, when the whole world is open, on an ordinary office laptop:

| What | Limit |
|---|---|
| Frame rate | 60 fps |
| One simulation step | 2 ms |
| Drawing one frame | 8 ms |
| Load to first screen | 3 s |
| Download, compressed, without songs | 500 kB |
| One song | 4.5 MB, streamed |

## 11. Testing

**Rule tests** (examples):

- Nothing disappears: a ledger of everything gained and used always matches what exists. This is also checked on every step while random commands are given.
- Two elves never reserve the same item.
- Deleting a ribbon or demolishing at any moment leaves no stuck elf or reservation.
- A ribbon with 0 elves is served by helpers, and each helper returns to its own ribbon.
- A building site is finished even when every elf has a ribbon.
- Two ribbons from one factory get equal shares, also when one has no elves. If one is full, the other gets everything.
- A nightmare stops its factory until Santa comes. The dark spreads around it, and heals when it is gone.
- A toy made in the dark stays odd all the way to the postcard.
- Same seed and commands → same final state.
- A toy in an elf's arms on Christmas Eve does not count for this year. It counts for the next one.
- Enough toys but a missing kind → the list is not full. All kinds but too small a total → not full either.
- In the simulation Santa leaves on 24.12 with or without a full list, and the elves do not stop. `Game` stops the real game if the list is not full.
- A lost year starts again from exactly the village of its first morning.
- Every year asks for more toys and more work than the one before, checked for forty years.
- Skipping gives exactly the same village as waiting.
- A village can be saved and opened at any moment and goes on the same way.

**Simulated player:** `tests/bot/planner.ts` plans and plays any year through the same commands as a human, starting from what the village already has. Each campaign goes from year 1 on in one village and is a test file of its own, so that they run at the same time.

| Result | Requirement |
|---|---|
| A move every second | Fills the list in years 1–11 on both difficulties, within 10 s of the time planned for it (`PAR` in `tests/bot/balance.ts`) |
| A move every 2 s | Fills nightmare years 1–9 |
| A move every 4 s | Fills nightmare years 1–5, and Casual years 1–11 with 20 s to spare |
| Never chasing nightmares | Misses nightmare years 6–9 |

The clear ground must grow in each of the first nine years, and the planned times from one third of them to the next. `npm run balance` prints when each list was full. It is run whenever a number in `data/` changes.

**Browser test**, by hand for now: opens the game, starts the tutorial, builds a sawmill, draws a ribbon, and checks that planks appear with no errors in the console.

## 12. Commands and publishing

```
npm run dev        development server
npm test           rule tests
npm run balance    balance report
npm run build      finished game into dist/
npm run bundle     the whole game as one file, bundle/index.html
```

`dist/` is static and works on any web host. Paths are relative, so it also works in a subfolder. The game makes no network requests after loading and collects no data.

`bundle/index.html` holds the code, font and music in itself (about 17 MB), so it plays by double-click, without a server. `scripts/bundle.mjs` makes it and stops with an error if something could not be packed in.
