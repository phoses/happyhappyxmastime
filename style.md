# Happy Happy Christmas Time: style

How the game looks, moves and sounds. Rules are in [mechanics.md](mechanics.md), implementation in [technic.md](technic.md).

## 1. The idea

**A child drew this with crayons on the back of an old wish letter, and then it started to move.**

Everything follows from that. Lines miss their corners. Colour goes over the edge. Elves have legs like sticks. The drawing is clumsy, but never careless: shapes are simple, silhouettes are clear, and the player always knows what is what.

**On the hard road the child falls asleep, and the drawing keeps moving.** Level 1 and the whole Christmas road are all warmth. On the nightmare road each level is a little more of a bad dream, and level 10 is one from edge to edge. Section 13 tells how.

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
│ [calendar 14.12]      wish letter: ◉ 6/8  ♥ 3/8   Σ 9/18 │
│                                                   [pause]│
│                          MAP                             │
│                                                          │
│ [idle elves: 2]                                          │
│ [wood 4, planks 7]  [1][2][3][4][5][6][7][8]  buildings  │
└──────────────────────────────────────────────────────────┘
```

- **Calendar:** a wall calendar whose pages are torn off and flutter away. A shrinking candle beside it shows the exact time.
- **Wish letter:** a toy that has reached its minimum gets a crayon tick.
- **Font:** Patrick Hand (open licence), stored with the game. At least 16 px. Numbers are large.
- **Tone:** short, warm sentences without blame. "The sawmill is hungry for wood." Not: "ERROR: insufficient input."

Accessibility:

- Text contrast at least 4.5:1. In the evening light, panels stay light.
- Colour is never the only signal; shape always says the same.
- Buttons at least 44×44 px. All menus work with a keyboard.

## 10. Screens and story moments

1. **Title:** HAPPY HAPPY CHRISTMAS TIME in crayon letters on two lines. It gives nothing away about the nightmares.
2. **Level map:** an advent calendar where each level is a door. After level 1, two tabs switch between Christmas and Nightmare; the nightmare doors get darker one by one.
3. **The choice** after level 1: a cream card with a teddy, a train and a robot, and a dark violet card with what became of the teddy.
4. **Start of level:** an envelope falls onto the map and opens as the wish letter.
5. **24.12:** the last page falls and everything freezes. The candle goes out, stars come on one by one, and Santa climbs into the sleigh.
6. **Win (about 15 s, can be skipped):** the sleigh flies over a round, crayon-drawn Earth. **The toys the player made** fall by parachute, and one window lights up for each. Finally the whole world glows, and stars are given.
7. **Game over:** the sleigh stays in the yard with snow on it. Santa sits on the steps and an elf brings him cocoa. The letter shows what was missing. Sad, but kind: "Almost! Shall we try again?"

## 11. Sound

As if played by children on classroom instruments: glockenspiel, recorder, ukulele, shaker, toy piano. Slightly out of time on purpose.

- **Music:** original melodies only, no existing carols. Five loops, each used in two levels, in three layers: a calm start, a busier middle with drums, and a hurried final 30 s.
- **Production is rhythm:** every factory has its own soft sound (saw, bubble, clink), so a working factory sounds good and a stopped one is noticeably quiet. Factory sounds follow the beat of the music. When a factory has been still for three seconds, an elf mumbles a question.
- **Elves** talk in short nonsense syllables. Three moods: happy, puzzled, hurried.
- **Key sounds:** ribbon tied, building finished, toy in the sleigh (a bell that rises with each toy), day changes, 30 s left.
- At most 8 sounds at once. Repeated sounds vary in pitch by ±5%.

## 12. Final check for every new drawing

1. Is it recognisable as a black silhouette at half size?
2. Could a seven-year-old have drawn it, on a very good day?
3. Does it use only colours from section 2?
4. Does it say something through motion when it works, and when it stops?

## 13. The nightmare

Only on the nightmare road. The mood goes from 0 in level 1 to 1 in level 10. Things change in this order, so every level has something new to notice:

| From level | What changes |
|---|---|
| 2 | Eyes in the trees, one berry that looks back, sheep with a red eye, a third eye on the teddy, spirals in the snow, eyes outside the paper |
| 3 | Eyes on the buildings, an angry stove, everything leans a little. The first nightmare |
| 4 | Yellow elf eyes, skulls among the rocks, something under the ice, cracks |
| 5 | Trees and sheep grin, Santa's eyes glow, a heartbeat under the music |
| 6 | Dead trees, buildings with teeth, sharp elf smiles, toys all wrong. Only Santa carries light |
| 7 | Santa grows horns, sheep grow extra legs |
| 8–9 | Hollow elf eyes, black wool, dark red lakes, red eyes |
| 10 | All of it. Snow is ash and embers, and the Earth itself grins when the sleigh flies |

- Colours sink towards violet. Only eyes, teeth, embers and signs stay bright.
- Signs, tags and panels are drawn above the darkness and must stay easy to read.
- **The nightmare:** a horse skull on a body of black smoke, with thin hands. It shivers when Santa comes close, then dissolves into stars.
- **Tunes** are the same ones, lower, slower and out of tune, as if the music box were running down.
- **Letters** are short and calm. The less they explain, the better: "The handwriting is yours."
- After level 10 Santa wakes up. It was only a dream. Almost.
