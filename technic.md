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
| Sound | Web Audio, synthesised | No licensing questions, small download |
| Tests | Vitest, plus Playwright for a browser smoke test | The simulation can be tested without a browser |
| Saving | localStorage | No server or accounts |

No runtime libraries. If Canvas 2D misses the performance budget in section 10, only `render/` needs replacing, for example with PixiJS.

Supported: the two latest versions of Chrome, Edge, Firefox and Safari. Desktop first, tablets second.

## 2. Main principle: simulation and drawing are separate

```
input ──► commands ──► simulation (20 steps/s) ──► state ──► drawing (60 fps)
                             │                                    interface
                             └──► events ──► sound, effects
```

- The **simulation** knows nothing about the screen, sound or real time.
- **Drawing** only reads the state and never changes it.
- The player affects the game only through **commands**. The simulated player in the tests uses the same commands.

This makes it possible to run a five-minute level in a fraction of a second in tests, which the balancing depends on.

## 3. Files

```
index.html
style-test.html         page for judging the drawings, not in the finished build
src/
  main.ts              startup, camera, frame loop
  game.ts              ties real time to the simulation
  mood.ts              how much of a nightmare the level is, and what that does to colours
  data/
    items.ts           items
    buildings.ts       costs, recipes, times
    toys.ts            blueprints
    levels.ts          level goals and maps of both roads
    tuning.ts          speeds, limits, other constants
    strings.ts         all visible text
  sim/
    state.ts           state types, new level
    step.ts            one simulation step
    commands.ts        command validation and execution
    elves.ts           elf state machine
    stock.ts           what fits where, reservations
    factories.ts       production
    flow.ts            pathfinding
    hazards.ts         nightmares, storms, late letter
    result.ts          win, loss, stars
    rng.ts             seeded random numbers
  render/
    iso.ts             coordinate conversion
    scene.ts           draw order, camera
    crayon.ts          hand-drawn line and fill
    sprites/           elf, santa, buildings, nature, items, haunt (eyes, teeth, dead trees, the nightmare)
    effects.ts         snow, smoke, sparkles
  ui/                  hud (bars, cards), screens (title, level map, letter, result), hints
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

interface LevelDef {
  id: number;
  name: string;
  elves: number;
  minimums: Partial<Record<ItemId, number>>;
  total: number;
  buildings: BuildingId[];     // available in this level
  map: string[];               // one character per tile
  seed: number;
  wood?: number;               // in the storehouse at the start, if not 14
  storms?: number[];           // when blizzards begin, in seconds
  mares?: number[];            // when nightmares set out, in seconds
  letter?: number;             // when the late letter comes, in seconds
  toys?: ToyId[];              // what workshops can make, if not just the wish letter
}
```

`ROADS` holds ten levels for each road. The Christmas levels are made from the nightmare ones: same map and seed, but own goals, 2 more elves, and no gloom, kettle or nightmares.

`drawMap` in `data/maps.ts` makes each map from a short plan: size, places, groves, lakes and deep snow. The result is text, one character per tile:

```
.  snow      ~  lake       :  deep snow
W  spruce    O  rock       S  sheep     B  berry bush     G  gloom puddle
H  storehouse (top corner)              X  sleigh (top corner)
@  Santa's start
```

Map size is 18×18 in level 1 and 48×48 in level 10.

## 5. State

```ts
interface GameState {
  tick: number;                // 0 … 6000 (300 s × 20)
  tiles: Tile[];               // terrain, tread count, occupant
  santa: { pos: Vec; path: Vec[] };
  elves: Elf[];
  buildings: Building[];       // storehouse and sleigh included
  sources: Source[];
  ribbons: Ribbon[];
  nights: number[];            // when nightmares set out, in ticks
  mares: Mare[];               // the ones that are here: position, target, how scared
  goal: Goal;                  // may change through the late letter
  rng: number;
  events: GameEvent[];         // cleared each step after being read
}

interface Building {
  id: number; kind: BuildingId; at: Vec;
  workLeft: number;            // > 0 = under construction
  input: Stock; output: Stock;
  reservedIn: Stock; reservedOut: Stock;
  recipe?: Recipe; progress: number;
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
  carry?: { item: ItemId; count: number };
}
```

The state is plain data. It can be copied and compared, so a test can require that the same seed and commands always give the same result.

## 6. One simulation step

Always in this order:

1. Execute the player's commands.
2. Hazards: move nightmares, start or end a storm, deliver the late letter.
3. Assign elves: ribbons towards their wanted count, then builders to sites, then helpers to other ribbons.
4. Move elves and advance their work.
5. Advance factories.
6. Update trodden tiles.
7. After each delivery to the sleigh: stop if the wish list is complete. At tick 6000: check the result and stop.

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

**Pathfinding** uses one distance field per destination: Dijkstra from the destination outwards, weighted by terrain. Every elf going there follows the same field towards smaller values. The heap uses plain number arrays, which keeps it cheap on a 48×48 map. Fields are recalculated only when buildings change or a tile becomes a path. New paths are checked once a second.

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
- Ground is drawn into 8×8-tile chunks that are redrawn only when they change.
- Sprites are made at the screen's pixel density, at most 2×.

### Mood

`mood.ts` turns the road and the level number into a value. The Christmas road is always 0. The nightmare road goes from 0 (level 1) to 1 (level 10). The rules never read it.

- `Crayon` tints every colour by the mood. Colours that start with `!` stay as they are, for glowing eyes and the like.
- Sprites read the mood when they are drawn: eyes, teeth, dead trees, leaning houses.
- When the mood changes, `forget()` throws the sprites away and `warmUp()` makes new ones while the player reads the letter. It reads back one pixel of each, so that the painting really happens within its time slice; without that, the work piled up into 0.7 s freezes.
- /style-test.html?level=10 shows every drawing as it is in level 10.
- Tunes are lowered, slowed, put in a darker scale and detuned by `dreamt` in `audio/tunes.ts`.

## 9. Interface, sound, saving

- **Interface:** HTML elements read the state 10 times a second and update only what changed. Bubbles above buildings are drawn on the canvas so that they follow the map.
- **Input:** Pointer Events handle mouse and touch in the same code.
- **Sound:** starts at the player's first click, as browsers require. Volume settings for music and effects are separate, and M turns everything off. Notes are scheduled 0.35 s ahead by the drawing loop. A tune is written as one digit per eighth note in `audio/tunes.ts`. Five tunes are shared by the ten levels.
- **Saving:** key `elfctrio.save.v1` (the game's first name, kept so that no progress is lost) with the chosen road, and for each road its unlocked levels, stars and best totals. A win in level 1 counts on both roads. Saves from before the two roads count as Christmas. Settings (music, effects, calm lines) are in the same save. A broken or missing save starts fresh instead of crashing. A level in progress is not saved.

## 10. Performance budget

Measured on the largest level in the game on an ordinary office laptop:

| What | Limit |
|---|---|
| Frame rate | 60 fps |
| One simulation step | 2 ms |
| Drawing one frame | 8 ms |
| Load to first screen | 3 s |
| Download, compressed | 500 kB |

## 11. Testing

**Rule tests** (examples):

- Nothing disappears: a ledger of everything gained and used always matches what exists. This is also checked on every step while random commands are given.
- Two elves never reserve the same item.
- Deleting a ribbon or demolishing at any moment leaves no stuck elf or reservation.
- A ribbon with 0 elves is served by helpers, and each helper returns to its own ribbon.
- A building site is finished even when every elf has a ribbon.
- Two ribbons from one factory get equal shares, also when one has no elves. If one is full, the other gets everything.
- A nightmare stops its factory until Santa comes.
- Same seed and commands → same final state.
- A toy in an elf's arms at tick 6000 does not count.
- Enough toys but a missing kind → game over. All kinds but too small a total → game over.
- The calendar shows 24 only at tick 6000.

**Simulated player:** `tests/bot/planner.ts` plans and plays any level through the same commands as a human. Each level is played with one move a second and one move every 2 s, and nightmare levels 1–6 also with one every 4 s. Christmas levels are played with one every second and one every 4 s.

| Result | Requirement |
|---|---|
| A move every second | Wins every level on both roads, within 10 s of the time planned for it (`PAR` in `tests/bot/balance.ts`) |
| A move every 2 s | Wins every nightmare level |
| A move every 4 s | Wins nightmare levels 1–6, and every Christmas level with 20 s to spare |
| Never chasing nightmares | Loses levels 3, 6, 8 and 10 |
| Doing nothing | Loses every level |

The planned times, map sizes and elf counts must all rise from level to level. `npm run balance` prints the finishing time of each level. It is run whenever a number in `data/` changes.

**Browser test:** opens the game, starts level 1, builds a sawmill, draws a ribbon, and checks that planks appear with no errors in the console.

## 12. Commands and publishing

```
npm run dev        development server
npm test           rule tests
npm run balance    balance report
npm run build      finished game into dist/
```

`dist/` is static and works on any web host. Paths are relative, so it also works in a subfolder. The game makes no network requests after loading and collects no data.
