# Happy Happy Christmas Time: mechanics

What the game is and how it plays. How it is built is in [technic.md](technic.md), how it looks and sounds is in [style.md](style.md), and the build order is in [plan.md](plan.md).

**This file owns every gameplay number.** The other documents refer to it and do not repeat values.

## 1. The game in short

You are Santa. It is December, the sleigh is empty, and you have five minutes. Command your elves to gather materials, build factories and carry goods between them until finished toys pile up in the sleigh. When the wish list is complete, or the clock runs out, it is 24.12.

Happy Happy Christmas Time is an original game in the factory-automation genre. Its twist is that **there are no conveyor belts or machines that move things: elves are the logistics.** Every item on the map is in somebody's arms, so the player's real resource is elf time.

Design pillars:

1. **Elves are the belts.** Growth means spending elves better, not only building more.
2. **Readable at a glance.** The player can see where the chain is stuck without opening a menu.
3. **Five tense, funny minutes.** Short rounds, quick retries, no waiting around.

4. **Two roads.** After level 1 the player chooses: an easy, ordinary Christmas, or a hard road where every level is a little more of a nightmare and level 10 is nothing else. Spooky and silly, never bloody.

## 2. Core loop

1. Read the wish letter: which toys, and how many.
2. Place buildings. Elves come and build them.
3. Draw **ribbons** (delivery routes) from resources to factories, factory to factory, and workshop to sleigh.
4. Find the bottleneck, then move elves, shorten routes or add a building.
5. 24.12: win or game over, then the next level or a retry.

## 3. Santa (the player)

- Walks freely at 4 tiles/s. Cannot cross water, trees, rocks or buildings.
- Can place buildings and ribbons anywhere on the map, near or far.
- **Cheer:** elves within 4 tiles of Santa walk, gather and build 30% faster. Standing at the bottleneck is a real tactic.
- **Chasing nightmares:** only Santa can do it, see section 11. On the nightmare road this is his main job from level 3 on.
- Santa does not carry or craft. That is what the elves are for.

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

Later levels need more ribbons than there are elves (level 3 has about 12 ribbons and 7 elves), so elves are not locked to one ribbon:

- An elf whose own ribbon has given it nothing to do for 2 s makes one trip on another ribbon that has work, then returns.
- It picks the ribbon that has waited longest since its last trip. Among equals, the nearest source wins. (Picking the nearest first left whole toy chains without a single trip.)
- Work counts only if the destination has room.

The player's elf numbers are therefore **priorities**: a ribbon with its own elf is served steadily, and one without is served when somebody has time. Placing elves well beats relying on helpers, because helpers lose 2 s each time and walk further.

### Trodden paths

Snow remembers. When elves have crossed a snow tile 12 times it becomes a path, and everyone walks 20% faster on it. Paths last for the whole level and reward tidy, shared routes.

## 6. Resources

| Resource | Source | Gives |
|---|---|---|
| Wood | Spruce grove | Planks, building material |
| Ore | Frosty rock | Tin, building material |
| Wool | Snow sheep (shorn, unharmed) | Cloth, teddy stuffing |
| Berries | Winterberry bush | Paint |
| Gloom | Gloom puddle (nightmare road, from level 6) | Bottled dread |

Sources never run out within a level. Distance and elf time are the limits, not scarcity. Up to 4 elves can gather from one source at once; others queue.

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
| Elf cabin | 8 planks, 4 cloth | 10 | +2 elves, at most 2 cabins per level | None |
| Dread kettle | 4 planks, 6 tin | 12 | 2 gloom → 1 bottled dread | 3 s |

Already on the map in every level:

- **Storehouse (2×2):** holds any amount of anything. Starts with 14 wood in every level: a sawmill, and the wood for two more buildings.
- **Sleigh (3×3):** accepts finished toys only.

Factory rules:

- Factories run by themselves when they have ingredients. No elf stands inside.
- Input holds enough for 3 batches, output holds 8 items. A full output stops the factory.
- Demolishing returns half of each material, rounded down, and moves the contents to the storehouse.
- A building cannot be placed where it would cut off a building, a source or the sleigh from the rest.

Every factory shows its state: **working**, **missing an ingredient** (which one), **output full**, or **haunted**. These signs are the main tool for finding bottlenecks.

## 8. Toys and blueprints

The player selects a blueprint in each toy workshop. Changing it takes effect after the current toy, and unusable ingredients go to the storehouse.

| Toy | Blueprint | Time | Elf time per toy* | First wished for (nightmare road) |
|---|---|---|---|---|
| Spinning top | 1 plank + 1 paint | 4 s | 14.5 s | Level 1 |
| Teddy bear | 2 cloth + 1 wool | 6 s | 25.9 s | Level 2 |
| Toy train | 2 plank + 1 cog + 1 paint | 8 s | 32.8 s | Level 3 |
| Cuddly spider | 1 cloth + 2 cog + 1 paint | 8 s | 42.7 s | Level 4 |
| Music box | 1 plank + 2 cog + 1 cloth | 10 s | 42.7 s | Level 5 |
| Doll that blinks | 1 cloth + 1 plank + 1 dread | 8 s | 28.2 s | Level 6 |
| Robot | 2 tin + 2 cog + 1 paint | 12 s | 52.6 s | Level 7 |
| Jack-in-the-coffin | 2 plank + 1 cog + 1 dread | 10 s | 36.6 s | Level 7 |
| Beating tin heart | 1 tin + 1 paint + 2 dread | 12 s | 38.1 s | Level 9 |

\* Total gathering and carrying for one toy, sleigh included, with every leg 6 tiles long. Formula in section 12.

A workshop can make only the toys on the wish letter of its level.

The Christmas road uses only the five ordinary toys: tops, teddy bears, trains, music boxes and robots. On the nightmare road the ordinary toys change with the dream, in looks and name only: a teddy bear in level 2 has three eyes, and from level 6 on teddies bite.

## 9. Time

- A level lasts **at most 300 seconds**. The clock starts when the player closes the wish letter.
- The clock is a calendar: the level starts on 1.12 and reaches 24.12 exactly at 300 s, so one day is about 13 s.
- Only toys **in the sleigh** count. Toys in a workshop or in an elf's arms do not.
- Last 30 s: warning music, and the calendar shakes.
- Pausing stops everything. Nothing can be placed while paused, so the five minutes stay honest.

## 10. Winning and losing

The sleigh is checked every time a toy lands in it, and at 24.12. **Both** conditions must hold:

1. **Variety:** the minimum number of every toy on the wish letter.
2. **Total:** the minimum total number of toys. Any toy on the wish letter counts.

- **Win:** Santa flies around the world handing out the toys that were actually made. Then the next level opens. After level 1 comes the choice of road.
- **Game over:** Santa's sleigh stays home. The screen says what was missing ("3 trains short") and offers a retry. Earlier levels stay unlocked.

**The level ends at once when both conditions are met.** The calendar skips to 24.12 and the sleigh leaves. Otherwise the check is made when the time is up.

Stars, for replaying: ★ goal met, ★★ at least 20 s left, ★★★ at least 45 s left.

## 11. Levels

Ten levels on each road. Level 1 is the introduction and belongs to both. After it, every level has a bigger map, more elves and a harder wish letter than the one before.

**The choice.** When level 1 is won, the player picks Christmas (easy) or Nightmare (hard). Each road keeps its own open levels and stars. Two tabs on the level map switch between them at any time.

| | Christmas (easy) | Nightmare (hard) |
|---|---|---|
| Look, sound and letters | Friendly throughout | Darker with every level |
| Toys | The five ordinary ones | Twisted ones, and four that need more |
| Nightmares, gloom, dread kettle | None | Yes |
| Elves | 2 more than on the nightmare road | As in the table below |
| Maps | The same places, without gloom puddles | |

### The Christmas road

The total is the sum of the minimums.

| # | Name | Elves | Wish letter | New |
|---|---|---|---|---|
| 2 | Woolly Wishes | 8 | 8 tops, 8 teddies | Two chains at once |
| 3 | All Aboard | 10 | 6 teddies, 6 trains | Tin and cogs, elf cabin |
| 4 | Frozen Lake | 14 | 5 tops, 5 teddies, 5 trains | Lake to walk around |
| 5 | Little Melodies | 16 | 7 trains, 7 music boxes | Music box, deep snow |
| 6 | First Blizzard | 18 | 7 teddies, 7 trains, 7 music boxes | Blizzard at 2:00 |
| 7 | Tin Friends | 20 | 8 trains, 8 robots | Robot |
| 8 | One More Letter | 22 | 7 tops, 7 teddies, 7 robots | Late letter at 2:00 |
| 9 | Across the River | 24 | 8 teddies, 8 trains, 8 music boxes | River with two crossings, blizzard at 2:30 |
| 10 | The Longest Night | 28 | 6 tops, 6 teddies, 6 trains, 5 music boxes, 5 robots | Blizzards at 1:30 and 3:30 |

### The nightmare road

| # | Name | Map | Elves | Wish letter (minimums) | Total | Nightmares | New |
|---|---|---|---|---|---|---|---|
| 1 | First Snow | 18×18 | 5 | 10 tops | 10 | 0 | Introduction: building and ribbons, step by step |
| 2 | Woolly Whispers | 24×24 | 6 | 10 tops, 10 teddies | 22 | 0 | Two chains at once; something is odd |
| 3 | All Aboard, Nobody Waves | 28×28 | 8 | 8 teddies, 8 trains | 18 | 2 | Nightmares, tin and cogs, elf cabin |
| 4 | The Lake Looks Back | 32×32 | 12 | 6 teddies, 6 trains, 6 spiders | 20 | 3 | Lake to walk around |
| 5 | Lullaby Backwards | 34×34 | 14 | 6 trains, 7 music boxes, 6 spiders | 21 | 4 | Deep snow |
| 6 | Blizzard with Teeth | 36×36 | 16 | 11 teddies, 9 music boxes, 11 dolls | 33 | 4 | Gloom and the dread kettle, blizzards at 1:30 and 3:00 |
| 7 | The Kettle Hums | 40×40 | 18 | 6 robots, 8 dolls, 6 jacks | 22 | 5 | Robot, jack-in-the-coffin |
| 8 | One More Letter | 42×42 | 20 | 10 teddies, 6 robots, 10 jacks | 28 | 6 | Late letter at 2:00 |
| 9 | Across the Black River | 44×44 | 22 | 8 music boxes, 12 dolls, 10 hearts | 32 | 6 | River with two crossings, three blizzards |
| 10 | The Longest Nightmare | 48×48 | 26 | 7 each of teddies, spiders, dolls, jacks and hearts | 37 | 9 | Everything: two blizzards, letter at 2:30 |

Hazards:

- **Nightmare:** drifts in from the edge of the map at 2 tiles/s, over everything, and sits on a factory (a working one if it can). That factory stops, and elves within 3 tiles do everything at half speed. It never leaves by itself. When Santa has been within 4 tiles for 1 s, it flees. A warning at the edge of the screen shows where one is coming from.
- **Lake:** cannot be crossed.
- **Deep snow:** half walking speed until trodden into a path.
- **Blizzard:** elves walk 30% slower for 20 s, except on paths. Santa is not slowed. Announced 5 s ahead.
- **Late letter:** adds 4 toys to both the minimum and the total. It asks for the kind the player has delivered most of. Totals in the table do not include it.

Not built: **Endless December**, generated levels after the last one.

## 12. Balance

For average leg `D`, speed `v = 3`, capacity `c = 2`:

```
gather and deliver one item:  g = (c × 1.5 + 2D/v + 0.6) / c     D = 6 → 3.8 s
carry one item:               h = (2D/v + 0.6) / c               D = 6 → 2.3 s
```

These give the elf time per toy in section 8. How hard a level is, is measured instead of calculated: a simulated player plays it, and the time when the wish list is complete is the measure. It must rise from level to level on both roads, and Christmas must always be the easier one.

**Christmas**, where even the slow player must have 20 s to spare:

| Level | A move every second | Every 4 s |
|---|---|---|
| 1 | 93 s | 108 s |
| 2 | 140 s | 153 s |
| 3 | 165 s | 209 s |
| 4 | 182 s | 229 s |
| 5 | 192 s | 242 s |
| 6 | 197 s | 248 s |
| 7 | 199 s | 236 s |
| 8 | 206 s | 248 s |
| 9 | 222 s | 253 s |
| 10 | 250 s | 278 s |

**Nightmare:**

| Level | A move every second | Every 2 s | Every 4 s |
|---|---|---|---|
| 1 | 93 s | 95 s | 108 s |
| 2 | 168 s | 167 s | 178 s |
| 3 | 194 s | 198 s | 241 s |
| 4 | 216 s | 206 s | 253 s |
| 5 | 228 s | 241 s | 269 s |
| 6 | 236 s | 236 s | 294 s |
| 7 | 240 s | 256 s | too late |
| 8 | 245 s | 270 s | too late |
| 9 | 251 s | 256 s | too late |
| 10 | 283 s | 283 s | too late |

The simulated player knows where everything goes and never hesitates, so a person needs more time. Level 10 leaves it 17 s. **Levels 7–10 may well be too hard for a person**; if so, lower their totals first.

If Santa never chases a nightmare, the simulated player loses levels 3, 4 and 6–10. Level 5 can still be won.

**No level has been playtested by people yet.** Only that can tell whether the levels feel fair.

Tuning order when a level feels wrong: the total first, then number of elves, then distances. Recipes last, because they affect every level.

## 13. Controls

| Action | Mouse and keyboard | Touch |
|---|---|---|
| Move Santa | WASD or arrows, or click empty snow | Tap the ground |
| Move the view | Follows Santa; middle-drag to look around | Two-finger drag |
| Zoom | Wheel | Pinch |
| See the whole map | V, again to go back | Whole map button |
| Draw a ribbon | Drag from A to B; the view slides at the edge of the screen | Drag from A to B |
| Elves on a ribbon | Click the ribbon, then + / −, or wheel over it | Tap the ribbon, then + / − |
| Build | Bottom bar or keys 1–8, then click | Bottom bar, then tap |
| Cancel | Esc or right click | ✕ button |
| Demolish or delete | Select, then Delete | Select, then bin |
| Pause | P | Pause button |
| Sound off and on | M | Sliders in the pause menu |

## 14. Teaching

No separate tutorial. The wish letter explains what is new in each level.

Level 1 is the introduction. A yellow note shows one step at a time, "Step 1 of 9" and so on, with an arrow pointing at the place. The next step comes 1 s after the last one is done. Advice about idle elves (point 6) waits 8 s.

1. Build a sawmill.
2. Draw a ribbon from the spruces to the sawmill.
3. Draw a ribbon from the sawmill to the storehouse: buildings need planks.
4. Build a paint kitchen and a toy workshop, then connect them, one hint per step.
5. Draw a ribbon from the workshop to the sleigh.
6. Something is waiting for ingredients: add an elf.

## 15. Not in the first version

Conveyor belts, combat (nightmares are only chased away), research trees, elf hunger or mood meters, multiplayer, and a level editor.
