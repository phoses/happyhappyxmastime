# Happy Happy Christmas Time: mechanics

What the game is and how it plays. How it is built is in [technic.md](technic.md), how it looks and sounds is in [style.md](style.md), and the build order is in [plan.md](plan.md).

**This file owns every gameplay number.** The other documents refer to it and do not repeat values.

## 1. The game in short

You are Santa. It is New Year's Day, the sleigh is empty, and Christmas Eve is five minutes away. Command your elves to gather materials, build factories and carry goods between them until finished toys pile up in the sleigh. On 24.12 you fly off with the toys while the elves go on working. A week later you are back with a longer list.

**The game is one continuous run without levels, and it goes on for as long as every list is full.** A list that is not full on 24.12 is game over, and the player starts the same year again.

Happy Happy Christmas Time is an original game in the factory-automation genre. Its twist is that **there are no conveyor belts or machines that move things: elves are the logistics.** Every item on the map is in somebody's arms, so the player's real resource is elf time.

Design pillars:

1. **Elves are the belts.** Growth means spending elves better, not only building more.
2. **Readable at a glance.** The player can see where the chain is stuck without opening a menu.
3. **Five tense, funny minutes a year.** Every year has a goal, and nobody has to wait for it: the player can skip to 24.12.
4. **One village.** What the player builds stays from year to year, and the world around it opens up.
5. **Two difficulties.** Before the first year the player chooses: Casual, an ordinary Christmas, or Nightmare, which begins like Casual until creatures arrive and spread their nightmare over the village. How dark it gets depends on the player. Spooky and silly, never bloody.

## 2. Core loop

1. Read the wish letter: which toys, and how many.
2. Place buildings. Elves come and build them.
3. Draw **ribbons** (delivery routes) from resources to factories, factory to factory, and workshop to sleigh.
4. Find the bottleneck, then move elves, shorten routes or add a building.
5. 24.12: Santa leaves with the toys. On New Year's Day he is back with a harder list, and the village goes on from where it is.

## 3. Santa (the player)

- Walks freely at 4 tiles/s. Cannot cross water, trees, rocks or buildings.
- Can place buildings and ribbons anywhere on the map, near or far.
- **Cheer:** elves within 4 tiles of Santa walk, gather and build 30% faster. Standing at the bottleneck is a real tactic.
- **Chasing nightmares:** only Santa can do it, see section 11. On Nightmare this is his main job from year 2 on.
- Santa does not carry or craft. That is what the elves are for.
- From 24.12 until New Year he is away: no walking, no cheer, no chasing. Building and ribbons still work.

## 4. Elves

| Property | Value |
|---|---|
| Walking speed | 3 tiles/s |
| Carrying capacity | 2 items of the same kind |
| Gathering | 1.5 s per item |
| Picking up a load | 0.3 s |
| Dropping off a load | 0.3 s |
| Building | 1 work-second per second, at most 3 elves per site |

An elf is always in one of three jobs:

- **Idle:** waits near the sleigh and is available for work.
- **Builder:** idle elves go to building sites automatically, nearest first. They become idle again when the site is done. If a site has had no builder for 3 s, the nearest ribbon elf comes to build it and then returns to its ribbon.
- **Ribbon elf:** loops along its ribbon until reassigned.

If a ribbon elf is reassigned while carrying something, it finishes that delivery first. If the delivery is no longer possible, it takes the load to the storehouse. Items are never lost.

## 5. Ribbons: the main command

A ribbon is a standing order: "carry things from A to B". The player drags from A to B, and one idle elf starts at once. **+** and **−** on the ribbon change how many elves work it.

| From | To | What elves do |
|---|---|---|
| Resource | Factory, workshop or storehouse | Gather, then deliver |
| Factory | Factory, workshop or storehouse | Carry the product |
| Storehouse | Factory or workshop | Carry one chosen item |
| Workshop | Sleigh | Load finished toys |

Rules:

- The item is chosen automatically when only one fits. Otherwise the player picks from a small bubble.
- A ribbon that makes no sense (such as berries to the sawmill) is refused with a shake and a short reason.
- Elves wait up to 2 s for a full load, then leave with what they have. With nothing to carry, they stay and wait.
- Before leaving, an elf reserves its goods and the space at the destination. Two elves never walk for the same item.
- **Taking turns:** ribbons that leave the same place with the same item share it evenly. The line that has waited longest goes first, also when it has no elves of its own. A line whose destination is full loses its turn, so nothing is held back for it. The storehouse is never full: when it has enough, untie its ribbon.
- If no elf is idle, the ribbon is still created and shows **0 elves**. Helpers can still serve it.
- Deleting a ribbon frees its elves.

### Helping out

Later years need more ribbons than there are elves, so elves are not locked to one ribbon:

- An elf whose own ribbon has given it nothing to do for 2 s makes one trip on another ribbon that has work, then returns.
- It picks the ribbon that has waited longest since its last trip. Among equals, the nearest source wins. (Picking the nearest first left whole toy chains without a single trip.)
- Work counts only if the destination has room.

The player's elf numbers are therefore **priorities**: a ribbon with its own elf is served steadily, and one without is served when somebody has time. Placing elves well beats relying on helpers, because helpers lose 2 s each time and walk further.

### Trodden paths

Snow remembers. When elves have crossed a snow tile 12 times it becomes a path, and everyone walks 20% faster on it. Paths stay from year to year and reward tidy, shared routes.

## 6. Resources

| Resource | Source | Gives |
|---|---|---|
| Wood | Spruce grove | Planks, building material |
| Ore | Frosty rock | Tin, building material |
| Wool | Snow sheep (shorn, unharmed) | Cloth, teddy stuffing |
| Berries | Winterberry bush | Paint |
| Gloom | Gloom puddle (Nightmare, from year 5) | Bottled dread |

Sources never run out. Distance and elf time are the limits, not scarcity. Up to 4 elves can gather from one source at once; others queue.

## 7. Buildings

Buildings are paid for with materials from the storehouse, on placement. Only the sawmill needs nothing but wood, so everything else has to be earned: planks first, then tin and cloth. All factories take up 2×2 tiles.

| Building | Materials | Work-seconds | Recipe | Time |
|---|---|---|---|---|
| Sawmill | 6 wood | 8 | 1 wood → 1 plank | 2 s |
| Paint kitchen | 4 wood, 4 planks | 8 | 1 berry → 1 paint | 2 s |
| Toy workshop | 4 wood, 8 planks | 12 | Selected blueprint | See section 8 |
| Spinnery | 4 wood, 6 planks | 10 | 2 wool → 1 cloth | 3 s |
| Tin stove | 4 planks, 6 ore | 10 | 2 ore → 1 tin | 3 s |
| Cogworks | 6 planks, 4 tin | 12 | 1 tin → 1 cog | 2 s |
| Elf cabin | 8 planks, 4 cloth | 10 | +2 elves, at most 2 cabins per village | None |
| Dread kettle | 4 planks, 6 tin | 12 | 2 gloom → 1 bottled dread | 3 s |

Already on the map when a village is founded:

- **Storehouse (2×2):** holds any amount of anything. A new village starts with 14 wood: a sawmill, and the wood for two more buildings.
- **Sleigh (3×3):** accepts finished toys only.

Factory rules:

- Factories run by themselves when they have ingredients. No elf stands inside.
- Input holds enough for 3 batches, output holds 8 items. A full output stops the factory.
- Demolishing returns half of each material, rounded down, and moves the contents to the storehouse.
- A building cannot be placed where it would cut off a building, a source or the sleigh from the rest.

Every factory shows its state: **working**, **missing an ingredient** (which one), **output full**, or **haunted**. These signs are the main tool for finding bottlenecks.

## 8. Toys and blueprints

The player selects a blueprint in each toy workshop. Changing it takes effect after the current toy, and unusable ingredients go to the storehouse.

| Toy | Blueprint | Time | Elf time per toy* | First wished for (Nightmare) |
|---|---|---|---|---|
| Spinning top | 1 plank + 1 paint | 4 s | 14.5 s | Year 1 |
| Teddy bear | 2 cloth + 1 wool | 6 s | 25.9 s | Year 1 |
| Toy train | 2 plank + 1 cog + 1 paint | 8 s | 32.8 s | Year 2 |
| Cuddly spider | 1 cloth + 2 cog + 1 paint | 8 s | 42.7 s | Year 3 |
| Music box | 1 plank + 2 cog + 1 cloth | 10 s | 42.7 s | Year 4 |
| Doll that blinks | 1 cloth + 1 plank + 1 dread | 8 s | 28.2 s | Year 5 |
| Robot | 2 tin + 2 cog + 1 paint | 12 s | 52.6 s | Year 6 |
| Jack-in-the-coffin | 2 plank + 1 cog + 1 dread | 10 s | 36.6 s | Year 6 |
| Beating tin heart | 1 tin + 1 paint + 2 dread | 12 s | 38.1 s | Year 8 |

\* Total gathering and carrying for one toy, sleigh included, with every leg 6 tiles long. Formula in section 12.

A workshop can make every toy that has been wished for so far in this village. A new workshop starts with one from the current letter; an old one keeps its blueprint until the player changes it.

Casual uses only the five ordinary toys: tops, teddy bears, trains, music boxes and robots. On Nightmare a toy that is finished in the dark (section 11) comes out wrong: the teddy bites. It counts for the list like any other, looks wrong wherever it goes, and is counted on the Christmas postcard. When a pile holds both kinds, the wrong ones leave first.

## 9. Time

- A year lasts **300 seconds**, from 1.1 to 31.12. One day is about 0.8 s and one month about 25 s.
- The calendar shows the year, the date, the months gone by and the time left until 24.12, which comes 293 s after New Year.
- In the first year the clock starts when the player closes the wish letter. After that nothing stops it except a pause.
- **Skipping:** the player can let time run to 24.12 at 60 times the speed. The elves do all of their work on the way, nightmares included, so skipping gives exactly what waiting would have given. It takes about 5 s, stops by itself on 24.12, and can be stopped earlier.
- Last 30 s before 24.12: a warning chime, faster music, and the calendar shakes, unless the list is full.
- Pausing stops everything. Nothing can be placed while paused, so the five minutes stay honest.

## 10. Christmas

**The wish list is full** when both conditions hold. Only toys **in the sleigh** count:

1. **Variety:** the minimum number of every toy on the wish letter.
2. **Total:** the minimum total number of toys. Any toy counts.

**On 24.12 Santa leaves.** Everything in the sleigh goes with him, also what is more than the list asked for. A postcard shows the toys that were actually made flying around the world, and the stars. The elves go on working. What they finish before New Year waits in the yard and counts for the next list.

**On 1.1 Santa is back with the next list.**

**Game over:** if the list is not full when Santa leaves, the game stops and tells what was missing ("3 trains short"). The player can start the year again: the village goes back to exactly what it was on 1.1 of that year, with the same list. Earlier years are not lost. The tutorial cannot be lost.

Stars: ★ full by 24.12, ★★ full before December (274 s), ★★★ full before November (250 s). The pause page tells how many lists have been full, the stars, and how many toys have flown out.

## 11. The years

**The choice.** Before the first year the player picks Casual or Nightmare. Each has a village of its own, and the player can go from one to the other through the main menu. "New village" leaves the old one for good and begins again from year 1. "Start over" does the same from the pause page, and from the game over page after year 1. It asks first, and the village of the other difficulty stays. In the tutorial it begins the practice again.

**What stays.** Everything: buildings, ribbons, elves, cabins, trodden paths, the storehouse, and whatever is on its way. At New Year new elves move in until the number in the table is reached (elves from cabins come on top). Nightmares that nobody has chased away stay too.

**What opens.** Everything beyond the village lies in snow fog. Nobody can see or build there, and elves do not go in. **Santa clears it by walking into it**, from the first year on: when fog is 3 tiles away, everything he can reach within 7 tiles comes out of it, and groves always come out whole. Clicking on fog sends him there. What he has cleared stays clear. Besides that, for nine years each New Year clears a new piece of the world by itself (the map is 58×58 tiles, but its edge is never seen):

| Year | Opens | Where | What is there |
|---|---|---|---|
| 1 | The village clearing | Middle | Spruces, berries, sheep |
| 2 | The ore hill | East | Ore |
| 3 | The lake | West | Sheep, spruces, berries |
| 4 | The deep snow | North | Ore, berries |
| 5 | The marsh | South-west | Gloom, spruces, ore |
| 6 | The far hill | South-east | Ore, spruces, gloom |
| 7 | The high meadow | North-east | Sheep, spruces |
| 8 | Beyond the river | Far south | Berries, sheep, gloom |
| 9 | The rest | All around | |

| | Casual | Nightmare |
|---|---|---|
| Look and sound | Friendly throughout | The same, until a nightmare spreads (section 11) |
| Toys | The five ordinary ones | Also four strange ones that need more. Any toy made in the dark comes out wrong |
| Nightmares, gloom, dread kettle | None | Yes |
| Elves | 2 more than on Nightmare | As in the table below |

Times in the tables are minutes and seconds since New Year.

### Casual

The total is the sum of the minimums.

| Year | Elves | Wish letter | Total | New |
|---|---|---|---|---|
| 1 | 9 | 7 tops, 7 teddies | 14 | Two chains at once |
| 2 | 12 | 10 teddies, 9 trains | 19 | Tin and cogs, elf cabin |
| 3 | 15 | 14 tops, 14 teddies, 15 trains | 43 | Lake to walk around |
| 4 | 18 | 15 teddies, 15 trains, 14 music boxes | 44 | Music box, deep snow |
| 5 | 21 | 17 teddies, 17 trains, 14 music boxes | 48 | Blizzard at 2:00 |
| 6 | 24 | 18 teddies, 16 trains, 15 robots | 49 | Robot |
| 7 | 27 | 18 tops, 22 teddies, 21 robots | 61 | Late letter at 2:00 |
| 8 | 30 | 21 teddies, 21 trains, 20 music boxes | 62 | Blizzard at 2:30 |
| 9 | 34 | 16 tops, 16 teddies, 16 trains, 11 music boxes, 10 robots | 69 | Blizzards at 1:30 and 3:30 |

### Nightmare

| Year | Elves | Wish letter (minimums) | Total | Nightmares | New |
|---|---|---|---|---|---|
| 1 | 7 | 8 tops, 8 teddies | 18 | 0 | Two chains at once; something is odd |
| 2 | 10 | 12 teddies, 10 trains | 25 | 2 | Nightmares, tin and cogs, elf cabin |
| 3 | 13 | 14 teddies, 12 trains, 12 spiders | 40 | 3 | Lake to walk around |
| 4 | 16 | 14 trains, 13 music boxes, 15 spiders | 44 | 4 | Deep snow |
| 5 | 19 | 19 teddies, 18 music boxes, 19 dolls | 58 | 4 | Gloom and the dread kettle, blizzards at 1:30 and 3:00 |
| 6 | 22 | 14 robots, 22 dolls, 20 jacks | 60 | 5 | Robot, jack-in-the-coffin |
| 7 | 25 | 28 teddies, 18 robots, 30 jacks | 76 | 6 | Late letter at 2:00 |
| 8 | 28 | 25 music boxes, 32 dolls, 26 hearts | 86 | 6 | Three blizzards |
| 9 | 32 | 21 each of teddies, spiders, dolls, jacks and hearts | 112 | 9 | Everything: two blizzards, letter at 2:30 |

### From year 10 on

The years follow a rule, for ever:

- **The list** takes 7% more elf time every year (section 8), shared evenly between its toys. Casual keeps wishing for its five toys. Nightmare adds one old toy a year in years 10–13: music box, train, robot, top.
- **Elves:** 2 more every year, up to 60.
- **Nightmares** (Nightmare only): one more every year, up to 16.
- **Weather and post:** two or three blizzards and a late letter every year.

Because the lists grow without end and the elves do not, some year will be the last one with a full list. How far that is, is the player's record.

Hazards:

- **Nightmare:** drifts in from the edge of the fog at 2 tiles/s, over everything, and sits on a factory (a working one if it can). That factory stops, and the dark spreads around it. It never leaves by itself. When Santa has been within 4 tiles for 1 s, it flees. A warning at the edge of the screen shows where one is coming from.
- **The dark:** starts as a circle of 3 tiles around a nightmare that has sat down: it takes 2 s to reach that size, and from then on it grows 0.08 tiles a second, up to 14 tiles. When the nightmare has fled, the circle shrinks 0.15 tiles a second, so the snow heals from the edge inwards, about twice as fast as it was lost. New Year changes nothing. In the dark elves do everything at half speed, and workshops make toys that are wrong. Everything in it looks like a nightmare; weather, panels and music follow the share of the buildings that are in it.
- **Gloom puddles** always have 3 tiles of dark around them, which never heals.
- **Lake:** cannot be crossed.
- **Deep snow:** half walking speed until trodden into a path.
- **Blizzard:** elves walk 30% slower for 20 s, except on paths. Santa is not slowed. Announced 5 s ahead.
- **Late letter:** adds 4 toys to both the minimum and the total. It asks for the kind the player has delivered most of. Totals in the table do not include it.

## 12. Balance

For average leg `D`, speed `v = 3`, capacity `c = 2`:

```
gather and deliver one item:  g = (c × 1.5 + 2D/v + 0.6) / c     D = 6 → 3.8 s
carry one item:               h = (2D/v + 0.6) / c               D = 6 → 2.3 s
```

These give the elf time per toy in section 8. How hard a year is, is measured instead of calculated: a simulated player plays year after year in one village, and the time from New Year until the list is full is the measure. A village that already works makes up for a lot, so a single year may be a little quicker than the one before, but over three years it must get harder, and Casual must always be the easier one.

| Year | Casual, a move every second | Every 4 s | Nightmare, every second | Every 2 s | Every 4 s |
|---|---|---|---|---|---|
| 1 | 132 s | 146 s | 154 s | 149 s | 169 s |
| 2 | 150 s | 177 s | 166 s | 169 s | 191 s |
| 3 | 132 s | 154 s | 181 s | 174 s | 170 s |
| 4 | 175 s | 210 s | 191 s | 213 s | 249 s |
| 5 | 160 s | 171 s | 217 s | 236 s | 254 s |
| 6 | 188 s | 205 s | 231 s | 243 s | not required |
| 7 | 162 s | 173 s | 207 s | 213 s | not required |
| 8 | 180 s | 208 s | 223 s | 259 s | not required |
| 9 | 233 s | 249 s | 254 s | 263 s | not required |
| 10 | 186 s | 236 s | 246 s | not required | not required |
| 11 | 190 s | 215 s | 250 s | not required | not required |

Christmas Eve is at 293 s. On Casual even the slow player must have 20 s to spare. On Nightmare the quick player misses a list for the first time in year 12. The simulated player knows where everything goes and never hesitates, so a person needs more time.

If Santa never chases a nightmare, the simulated player misses every nightmare list from year 3 on, because the nightmares pile up and the dark spreads from year to year. The same happens to a player who skips every year without looking.

**No year has been playtested by people yet.** Only that can tell whether the lists feel fair.

Tuning order when a year feels wrong: the total first, then number of elves, then distances. Recipes last, because they affect every year.

## 13. Controls

| Action | Mouse and keyboard | Touch |
|---|---|---|
| Move Santa | WASD or arrows, or click empty snow | Tap the ground |
| Move the view | Follows Santa; middle-drag to look around | Drag on open snow, or with two fingers |
| Zoom | Wheel | Pinch |
| See the whole map | V, again to go back | Map button |
| Draw a ribbon | Drag from A to B; the view slides at the edge of the screen | Drag from A to B |
| Elves on a ribbon | Click the ribbon, then + / −, or wheel over it | Tap the ribbon, then + / − |
| Build | Bottom bar or keys 1–8, then click | Bottom bar, then tap, or drag: the building floats above the finger |
| Cancel | Esc or right click | ✕ button |
| Demolish or delete | Select, then Delete | Select, then bin |
| Skip to 24.12, stop skipping | N | ▶▶ 24.12 button |
| Read this year's letter again | L | Letter button |
| Pause | P | Pause button |
| Sound off and on | M | Sliders in the pause menu |

A finger is less exact than a mouse, so it also finds things up to 14 pixels away. When Santa is sent to a place the player has moved the view to, the view waits there until he arrives.

## 14. Teaching

The tutorial is optional, open from the title and the choice of difficulty, and played in a place of its own. It asks for 10 tops from 5 elves, ends when the list is full, cannot be skipped to 24.12 and is not saved. In the real game each year's wish letter explains what is new.

In the tutorial a yellow note shows one step at a time, "Step 1 of 9" and so on, with an arrow pointing at the place. The next step comes 1 s after the last one is done. Advice about idle elves (point 6) waits 8 s.

1. Build a sawmill.
2. Draw a ribbon from the spruces to the sawmill.
3. Draw a ribbon from the sawmill to the storehouse: buildings need planks.
4. Build a paint kitchen and a toy workshop, then connect them, one hint per step.
5. Draw a ribbon from the workshop to the sleigh.
6. Something is waiting for ingredients: add an elf.

## 15. Not in the first version

Conveyor belts, combat (nightmares are only chased away), research trees, elf hunger or mood meters, multiplayer, and a level editor.
