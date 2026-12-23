# Happy Happy Christmas Time: style

How the game looks, moves and sounds. Rules are in [mechanics.md](mechanics.md), implementation in [technic.md](technic.md).

## 1. The idea

**A child drew this with crayons on the back of an old wish letter, and then it started to move.**

Everything follows from that. Lines miss their corners. Colour goes over the edge. Elves have legs like sticks. The drawing is clumsy, but never careless: shapes are simple, silhouettes are clear, and the player always knows what is what.

**On the hard road the child falls asleep, and the drawing keeps moving.** The tutorial and all of Casual are warmth. Nightmare begins in the same friendly world, but its creatures turn everything around them into a bad dream, and only the player can stop it. Section 13 tells how.

All characters, buildings and music are designed for this game. No existing film, game, brand or illustrator is used as a model.

| Yes | No |
|---|---|
| Crayon, coloured pencil, paper | Smooth gradients, glossy surfaces, 3D |
| Wobbly, uneven outlines | Perfect circles and straight lines |
| Big heads, stick limbs, dot eyes | Realistic proportions |
| White space and calm snow | Detail everywhere |
| Warm and silly; later spooky and silly | Blood, gore, real cruelty, sudden shocks |

## 2. Colour

| Name | Hex | Use |
|---|---|---|
| Paper | `#FBF6E9` | Snow, background, panels |
| Shadow blue | `#C9DCEB` | Shadows on snow, paths, deep snow |
| Fog | `#E3ECF4` | Snow fog around the clear ground, and everything beyond. `#33264A` in the dark |
| Ice | `#8FC4DE` | Lake |
| Pencil | `#3B3440` | Outlines and text. Never pure black |
| Santa red | `#D8412F` | Santa, sleigh. **Nothing else on the map is this red** |
| Spruce | `#3F7D4E` | Trees, "working" |
| Mustard | `#EDB230` | Windows, stars, highlights |
| Wood | `#B87A45` | Wood, planks, buildings |
| Tin | `#8E9AAB` | Ore, tin, cogs |
| Berry | `#8E3B7A` | Berries, paint |
| Wool pink | `#F2A9B0` | Cloth, cheeks |

- About 70% of the map is paper-coloured. Colour marks things that matter.
- At most three crayon colours per object, plus the outline.
- Over the five minutes the paper darkens from morning to a blue evening (`#FBF6E9` → `#B9C3DE`), and windows begin to glow. The player feels the time without looking at the clock.

## 3. Line and texture

- **Outline:** 2.5 px at zoom 1, width varying ±25%. Each line is drawn twice, slightly offset. Ends overshoot corners by 1–3 px.
- **Wobble:** points move at most 1.5 px. More than that looks broken.
- **Fill:** diagonal crayon strokes at about 35°, with gaps showing paper. The fill sits 1–2 px off the outline.
- **Paper grain:** a light texture over everything, fixed to the screen.
- **Shadow:** one scribbled patch of shadow blue to the lower right. No blur.

## 4. Characters

**Santa:** about 1.6 tiles tall and shaped like a pear. The beard is one big scribble that covers half the body. Short legs, mitten hands, a slightly bent hat. Cheer shows as a loose ring of small yellow crayon stars around him.

**Elves:** about 1 tile tall, and half of that is head. Dot eyes, pink cheeks, big ears, stick arms and legs. The hat is the most important feature, because its shape and colour show the job:

| Job | Hat | Colour |
|---|---|---|
| Idle | Floppy, falls over the eyes | Light grey |
| Builder | Folded paper hat | Mustard |
| Gatherer | Tall and pointed | Spruce green |
| Carrier | Pointed, with a bobble | Ice blue |

Each elf gets a small personal feature, such as freckles, glasses, a missing tooth or a scarf. Whatever an elf carries is drawn large above its head with both arms up, so the flow of goods is visible from far away.

**Snow sheep:** a white scribble with four sticks and a face. It looks cold for a moment after shearing, then puffs up again.

## 5. Buildings

Each has one large, exaggerated feature that identifies it without text.

| Building | Feature | When working |
|---|---|---|
| Sawmill | Big toothed saw blade on the roof | Blade spins, sawdust flies |
| Paint kitchen | Overflowing cauldron as a roof | Purple bubbles |
| Tin stove | A round stove with a face and a crooked chimney | Cheeks glow, puffs of smoke |
| Spinnery | Giant ball of yarn on top | Ball turns |
| Cogworks | Two mismatched cogs on the wall | Cogs turn, a bit out of step |
| Toy workshop | Gift box with a lid for a roof | Lid bounces; the toy pops out |
| Elf cabin | Upturned boot with a door | Snoring "z z z" |
| Dread kettle | Round glass kettle with a long neck, and something in it that looks out | It bubbles, over green flames |
| Storehouse | Bulging sack with a patch | Swells as it fills |
| Sleigh | Large, red, drawn with the most care | Pile of toys grows |

**Under construction:** a dashed pencil sketch that is coloured in as work progresses.

**State signs** in a speech bubble, always with a shape as well as a colour:

- Working: no bubble. The animation is enough.
- Missing an ingredient: the item in a dashed outline with a question mark.
- Output full: a wobbly stack with an exclamation mark.

## 6. Items and toys

Each item must be recognisable at 20 px from its silhouette alone:

wood = log with rings · ore = angular lump · wool = cloud · berries = three dots and a leaf · gloom = a drop with eyes · bottled dread = a round bottle with a worried face · plank = slanted board · tin = bar · cloth = folded square · paint = dripping bucket · cog = cog

Toys are bigger, more colourful and drawn with extra love: a striped **spinning top**, a **teddy bear** with one button eye, a **train** with a smiling front, a **music box** with a tiny dancing spruce, and a square **robot** with a heart on its chest. Later wishes are stranger: a many-eyed cuddly **spider**, a **doll** with hollow eyes, a **jack** that jumps out of a coffin, and a patched **tin heart** that beats.

Blueprints are child's drawings on squared blue paper with white crayon, with ingredients joined by plus signs.

## 7. Ribbons

A ribbon is a gift ribbon lying on the snow in the colour of its item, with a bow at the destination. Small stitches move along it in the direction of travel. A tag at the middle shows the number of elves.

- Ribbons are faint by default and bright when pointed at or while drawing.
- While dragging, valid destinations wave a small flag and the others fade.
- A refused ribbon curls up and springs back.

## 8. Animation

- Characters move at **8 drawings per second**, like a flip book. Position on the map still moves smoothly.
- Every drawing alternates between 3 versions, so lines are always slightly alive.
- Exaggerate squash and stretch. Things bounce when they land.
- An elf's walk is 4 drawings: bouncing, with the hat trailing a step behind.

Small moments that make the world alive:

- An idle elf makes a snow angel, catches snowflakes on its tongue or falls asleep standing.
- A waiting elf taps its foot and looks at the player.
- Elves near Santa wave.
- A toy landing in the sleigh bounces once and gives off three stars.
- The first toy of each kind makes every elf jump.

**Reduce motion** (setting, and follows the system preference): lines stop wobbling, the screen does not shake, and there is less snow.

## 9. Interface

Panels are torn or cut paper held by tape. Buttons are drawn boxes that sag when pressed.

```
┌──────────────────────────────────────────────────────────┐
│ [calendar: year 3, 29.5.]  wish letter: ◉ 6/8  ♥ 3/8  Σ 9│
│ [▶▶ 24.12]                    [letter] [whole map] [pause]│
│                          MAP                             │
│                                                          │
│ [idle elves: 2]                                          │
│ [wood 4, planks 7]  [1][2][3][4][5][6][7][8]  buildings  │
└──────────────────────────────────────────────────────────┘
```

- **Calendar:** a wall calendar with the year on its red top, today's date, a row of twelve boxes for the months, and the time left until 24.12. The box of this month is yellow and December has a red edge. It shakes during the last 30 s if the list is not full.
- **▶▶ 24.12** under the calendar lets time run to Christmas Eve. While it runs, the button turns yellow and says Stop.
- **Nothing that happens at Christmas or New Year stops the game.** The postcard and the letter lie at the sides of the map and can be closed. On a small screen the letter comes first and the postcard after it.
- **On a phone** the buttons have short names or pictures only, and while a building looks for its place the lower bar makes room for the map.
- **Wish letter:** a toy that has reached its minimum gets a crayon tick.
- **Font:** Patrick Hand (open licence), stored with the game. At least 16 px. Numbers are large.
- **Tone:** short, warm sentences without blame. "The sawmill is hungry for wood." Not: "ERROR: insufficient input."

Accessibility:

- Text contrast at least 4.5:1. In the evening light, panels stay light.
- Colour is never the only signal; shape always says the same.
- Buttons at least 44×44 px. All menus work with a keyboard.

## 10. Screens and story moments

1. **Title:** HAPPY HAPPY CHRISTMAS TIME in crayon letters on two lines. It gives nothing away about the nightmares.
   A player with a village sees "Carry on" with the difficulty and the year.
2. **The choice:** a cream card with a teddy, a train and a robot, and a dark violet card with what became of the teddy. Each tells how far its village is.
3. **The first wish letter,** before the clock starts.
   **The fog** has no edge and no corners: soft puffs over the clear ground, crayon drifts further out, then plain colour to the edge of the screen.
4. **24.12:** the sleigh takes off from the yard with Santa and the toys, and leaves tracks in the snow. The elves go on working.
5. **The postcard:** a small picture at the right edge. The sleigh flies over a round, crayon-drawn Earth. **The toys the player made** fall by parachute, and one window lights up for each. Under it are the stars.
   **Game over** comes instead when the list is not full: a sheet of paper over the village that tells who is still waiting ("4 cuddly spiders short"), with a button to start the year again.
6. **New Year:** the sleigh lands, the new wish letter comes in at the left edge, new elves walk out, and the snow fog melts from the new land in about 4 s.
7. **The end of the tutorial:** a short note that sends the player to the real game.

## 11. Sound

The music is three recorded songs. The sounds of the game are made on classroom instruments, such as glockenspiel and toy piano.

- **Music:** three songs in `music/`, which melt into each other. *Happy Happy Xmas* is the ordinary song: the title, the tutorial, Casual, and Nightmare as long as the village is well. *Xmas vs Nightmare* plays while a part of the village is in the dark, and *Nightmare* when more than about half of it is. The last 30 s before 24.12 are played faster at the same pitch. With a full list there is no hurry.
- **Production is rhythm:** every factory has its own soft sound (saw, bubble, clink), so a working factory sounds good and a stopped one is noticeably quiet. Factory sounds follow the beat of the music. When a factory has been still for three seconds, an elf mumbles a question.
- **Elves** talk in short nonsense syllables. Three moods: happy, puzzled, hurried.
- **Key sounds:** ribbon tied, building finished, toy in the sleigh (a bell that rises with each toy), a new month, 30 s left, and Christmas Eve: a merry chime if the list is full, a short one if not.
- At most 8 sounds at once. Repeated sounds vary in pitch by ±5%.

## 12. Final check for every new drawing

1. Is it recognisable as a black silhouette at half size?
2. Could a seven-year-old have drawn it, on a very good day?
3. Does it use only colours from section 2?
4. Does it say something through motion when it works, and when it stops?

## 13. The nightmare

Only on Nightmare, and only where a creature has spread it. The first year looks just like Casual. When a nightmare sits down, its other world grows around it, and when it has fled, the snow comes back from the edge inwards. The border is ragged and soft, and it breathes. A dashed violet line shows how far elves are slow.

| Where | What changes |
|---|---|
| At the edge | Violet snow with spirals and cracks. Eyes in the trees and on the buildings, angry stoves, sheep that grin, yellow elf eyes |
| Deep inside | Dead trees, buildings with teeth, sharp elf smiles, hollow eyes, black many-legged sheep, dark red lakes, a horned Santa |
| The whole village, as more of it is taken | Fog turns violet and eyes open in it, panels go pale violet, the song changes, a heartbeat begins, and snow becomes ash and embers |
| Toys made in the dark | They bite, on the elves' arms, in the sleigh and on the postcard. If most of the load is like that, the Earth itself grins |

- Gloom puddles always lie in a small dark patch of their own.
- Colours sink towards violet. Only eyes, teeth, embers and signs stay bright.
- Signs, tags and panels are drawn above the darkness and must stay easy to read.
- **The nightmare:** a horse skull on a body of black smoke, with thin hands. It shivers when Santa comes close, then dissolves into stars.
- **Songs** follow the village: first Christmas against the nightmare, then only the nightmare, and back again as the snow heals.
- **Letters** are short and calm. The less they explain, the better: "The handwriting is yours."
- Nobody wakes up. The years go on.
