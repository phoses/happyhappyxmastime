# Happy Happy Christmas Time: plan

The order in which the game is built, and how we know each stage is done.

| Document | Decides |
|---|---|
| [mechanics.md](mechanics.md) | Rules and all gameplay numbers |
| [technic.md](technic.md) | Structure, data, performance, tests |
| [style.md](style.md) | Look, animation, interface, sound |

If the documents disagree, mechanics.md wins on rules and numbers. If building shows that a document is wrong, correct the document in the same commit as the code.

## Order and reasoning

The biggest question is **whether commanding elves with ribbons is fun**, so level 1 is made playable with plain shapes before any effort goes into art. The second is **whether five minutes is the right length for the goals**, so the simulated player comes before the later levels.

```
0 Base ► 1 Simulation ► 2 Playable level 1 ► 3 Whole round ► 4 Look ─┐
                              │                    │                 ├► 7 Polish ► 8 Release
                              ▼                    └► 5 All levels ──┤
                        DECISION: fun?                └► 6 Sound ────┘
```

Stages 4, 5 and 6 can be done in any order after stage 3.

---

## Stage 0: Base (done)

*Uses: technic 1, 3, 12*

- [x] Git repository, Vite, TypeScript strict, Vitest
- [x] Folder structure and the rule that `sim/` cannot import drawing code
- [x] `src/data/` filled from mechanics 4–8 and 11
- [x] Canvas that fills the window and stays sharp on high-density screens

**Done when:** `npm run dev`, `npm test` and `npm run build` work.

## Stage 1: Simulation without graphics (done)

*Uses: mechanics 4–9 · technic 2, 4–7, 11*

- [x] State, level loading from a text map, 20 steps/s, seeded random numbers
- [x] Commands with validation and reasons for refusal
- [x] Distance fields and the placement check
- [x] Elf states: gather, load, walk, unload, build
- [x] Ribbons, reservations, helping out
- [x] Factories: recipes, storage limits, stopping when full
- [x] Clock and result check
- [x] Rule tests from technic 11
- [x] First simulated player for level 1

**Done when:** the simulated player passes level 1 in a test, doing nothing fails it, and all rule tests pass.

## Stage 2: Playable level 1 with plain shapes (done)

*Uses: mechanics 3, 5, 13 · technic 8, 9*

- [x] Isometric drawing with coloured boxes, sorting, camera, zoom
- [x] Santa walking and cheer
- [x] Picking objects with the mouse
- [x] Drawing ribbons by dragging, + / −, deleting
- [x] Building bar, placement preview, demolishing
- [x] Factory state signs
- [x] Plain clock and toy counter

**Done when:** a person can play level 1 from start to finish in the browser.

### Decision point: is it fun? ← still open

Let 3–5 people play without instructions and watch. Continue if most of them:

- draw their first ribbon within a minute without help
- can point out where the chain is stuck
- want to play again

If not, change the ribbons, elf speed or map size **now**. Art will not fix this.

## Stage 3: A whole round (done)

*Uses: mechanics 9, 10, 14 · technic 9 · style 9, 10*

- [x] Title, level map, wish letter, pause
- [x] Calendar from 1.12 to 24.12 and the final 30 s warning
- [x] Win, game over with the reason, stars, retry
- [x] Saving progress
- [x] Level 1 hints
- [x] Levels 2 and 3: teddy bear, train, all factories, elf cabin

**Done when:** levels 1–3 can be played in a row, and progress survives a page reload.

## Stage 4: Hand-drawn look

*Uses: style 1–9 · technic 8, 10*

- [x] `crayon.ts`: wobbly line, crayon fill, paper grain
- [x] **Style test first:** one elf, one sawmill, one spruce and snow. Approve these before drawing the rest. **Approved.** All drawings are on one page: `npm run dev`, then /style-test.html
- [x] Santa and elves: walk, carry, gather, build, idle moments
- [x] Buildings: under construction, working, stopped
- [x] Resources, items, toys, blueprints
- [x] Ribbons, trodden paths, snowfall, evening light
- [x] Interface in the paper style
- [x] World flight and game-over scene

**Done when:** no plain shapes remain, every drawing passes the check in style 12, and the performance budget holds.

## Stage 5: All levels

Ten levels instead of the eight first planned. Level 1 is an introduction, and maps grow from 18×18 to 48×48.

*Uses: mechanics 6–8, 11, 12 · technic 11*

- [x] Music box and robot
- [x] Lake, deep snow, blizzard, late letter
- [x] Level 1 as a step-by-step introduction
- [x] Maps and letters for levels 1–10
- [x] Whole-map view, and a camera that suits big maps
- [x] Simulated player for every level at two speeds, `npm run balance`
- [x] Tuning in the order given in mechanics 12
- [x] Two roads after level 1: Christmas (easy) and Nightmare (hard)
- [x] Nightmares, gloom and strange toys; every level after the first a little darker
- [x] Buildings that cost more than wood, and ribbons that take turns
- [ ] A person has passed each level at least once
- [ ] Endless December (optional)

**Done when:** the simulated player table in technic 11 holds for all ten levels, and a person has passed each level at least once.

## Stage 6: Sound

*Uses: style 11 · technic 9*

- [x] Instruments and effects with Web Audio
- [x] Factory sounds, elf chatter, key sounds
- [x] Five original loops, each used in two levels, with three layers, and darker with every level
- [x] Separate volume for music and effects

Checked by measuring, not by ear: factories that stop make the sound effects about 9 dB quieter, and the last 30 s are faster and fuller. **Somebody should still listen to it.**

**Done when:** a player with closed eyes can hear when a factory stops and when the last 30 s begin.

## Stage 7: Polish

*Uses: style 8, 9 · mechanics 13 · technic 10*

- [x] Touch controls: two fingers move and zoom, Cancel button. Tested with simulated fingers only
- [ ] Try it on a real tablet
- [x] Reduced motion, contrast, keyboard use of menus
- [ ] Testing in Edge, Firefox and Safari (so far only in the built-in Chromium browser)
- [x] Performance on level 10: 60 fps on this computer, with a few slower frames (the slowest took 39 ms)
- [ ] Second round of play testing with new people, then tuning

**Done when:** no known bug prevents finishing a level, and the budget holds in every supported browser.

## Stage 8: Release

*Uses: technic 11, 12*

- [x] Browser smoke test passes on the finished build
- [x] Font licence included (`dist/font-licence.txt`)
- [ ] Check that the name Happy Happy Christmas Time can be used publicly
- [ ] Publish `dist/` to the chosen host

**Done when:** the game opens from a public address and level 1 can be completed there.

---

## Risks

| Risk | How it shows | Response |
|---|---|---|
| Too many ribbons, map becomes a mess | Players lose track in level 4 | Fade other ribbons, let one ribbon serve several destinations |
| Five minutes is too short to build and produce | Tidy simulated player fails | Lower totals or shorten distances. The five minutes stay |
| Helpers do everything and choices stop mattering | Sloppy simulated player passes level 6 | Raise the helping delay from 2 s |
| Elves get stuck waiting for each other | "Nobody gets stuck" tests fail | Reservations; as a last resort, a waiting elf takes its load to the storehouse |
| Art drawn by code looks stiff | Style test in stage 4 is not convincing | Draw the main characters by hand and scan them; the rest stays the same |
| Wobbling lines tire the eyes | Comments in play tests | Slower or smaller wobble; the setting already exists |

## If something has to go

Drop in this order: Endless December → late letter → touch controls → idle moments → snowstorm → the last levels.

**Never drop:** ribbons, the five-minute clock, the hand-drawn look, or the world flight with the toys the player made.

## Choices made on your behalf

The original idea left these open. They are easy to change before stage 1 and laborious after it.

1. **Elves get routes, not individual orders.** Selecting elves one by one would be too slow for five minutes.
2. **Santa walks on the map**, speeds up nearby elves and chases nightmares away, instead of being only a mouse pointer.
3. **Factories run without an elf inside.** Elves build and carry.
4. **Winning needs both variety and total.** Missing either one is game over.
5. **Game over retries the same level** instead of starting again from level 1.
6. **Ten levels on each of two roads.** An endless mode can be added later.
7. **The game text is in English**, in one file, so Finnish is easy to add.

## Where we are (22.12.2026)

The game is now called Happy Happy Christmas Time (it was Elfctrio; the folder and the save key still are). After level 1 the player chooses between two roads of nine levels: an easy Christmas and a hard nightmare. All 115 tests and the build pass.

Latest changes: the choice of road, separate progress for each, and the new name. Before that: buildings cost planks, tin, ore and cloth as well as wood; the storehouse starts with 14 wood; ribbons from one factory take turns; nightmares that only Santa can chase away; gloom, bottled dread and four strange toys; levels 2–10 are harder and have a nightmare look, sound and text.

Tried in the browser, on the development server:

- The first steps of the new introduction by mouse, up to planks going to the storehouse
- Levels 3, 6 and 10 in the middle of a game set up by the simulated player, and the ending of level 10
- Level 10 runs at 60 fps. Opening a level with a new mood freezes the picture for about 0.8 s behind the letter

- The choice after level 1, switching roads on the level map, and Christmas level 6 in the middle of a game

Nobody has played levels 2–10 by hand on either road. The late nightmare levels may be too hard.

Not tried: the darker tunes, the nightmare sounds and the heartbeat by ear.

To continue: `npm install` once, then `npm run dev`, then open http://localhost:5173/

## Next step

Everything that can be done without other people is done. What is left needs somebody else:

1. **Play it, with sound on.** Let 3–5 people start from level 1 and go as far as they can. This is still the most useful test: is it fun, and where does it get too hard?
2. **Try it on a tablet and in Firefox and Safari.**
3. **Check the name.** Happy Happy Christmas Time is made of common words, so check that nobody uses it for a game or a song before the game is public.
4. **Choose where to publish** `dist/`.
