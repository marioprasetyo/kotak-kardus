# Kotak Kardus: refinement plan

> The standard for everything new is the [design system](.claude/skills/kotak-kardus-design-system/SKILL.md), and [NOTES.md](NOTES.md) says what is in the game now. Where this plan says something else, those two are right.

Status: **Stage 1 in progress.** Written 25 December 2026, updated 26 December 2026.

| Stage | State |
| --- | --- |
| 0. Safety net | Done. The original is saved as `v1-prototype` |
| 1. Look test, part 1: softer light, no outlines | Done, you approved it. See [before and after](previews/stage1-before-after.jpg) |
| 1. Look test, part 2: Blender objects, painted textures, light on cloth and wood | Done, waiting for your opinion. See [the desk before, in the morning and in the evening](previews/stage1-desk-before-morning-evening.jpg) |
| 1. Look test, part 3: morning and evening | Done, waiting for your opinion. See [the room](previews/stage1-room-morning-evening.jpg) |
| 1. Look test, part 4: every item on the floor, and the clothes | Done, waiting for your opinion. See [the floor before and after](previews/stage1-items-before-after.jpg) and [the clothes](previews/stage1-clothes-before-after.jpg) |
| Phone and tablet, in the browser: phones sideways, two fingers for the camera | Done on simulated screens. **Not tried on a real phone yet.** See [the pictures](previews/stage1-phone-tablet.jpg) |
| 2. Hands and camera | Mostly done: dragging, stacking, hanging, drawers, automatic zoom |
| 3. Fill the room | Started: 32 things in 5 boxes. The room starts bare, you make the bed and hang the decorations |
| 4. Life and sound | Started: music, evening light, sounds made in code |
| 5. Test with people | Not started |

## The goal

Give Kotak Kardus the soft, cosy look of *Camper Van: Make it Home* and the same pleasure of finding a home for every little thing. Keep what is already yours: Yogyakarta in 1995, a child's first room, a letter from Mom, and belongings that carry a story.

We borrow the **feeling**, not the content. Every model, pattern, icon and character stays our own.

**We finish one room to a high standard before making a second one.** Game makers call this a *vertical slice*: one thin piece of the game, complete from top to bottom. It shows us what "good" costs before we multiply it.

**It must play well on phones, tablets and computers** *(added 26 December)*. One link, the same room, controls that fit a finger as well as a mouse.

## Where the game was on 25 December

I opened all four boxes, put five things away and looked around the room up close.

**Already good, keep it:** cutting the tape, the tipping box, the letter, clothes that change between folded and hanging, the way things follow your hand, the batik cover, the rattan doors, the view from the window.

**What separates it from your four screenshots:**

| | Camper Van screenshots | Kotak Kardus now |
| --- | --- | --- |
| Lines | No outlines. Shapes are separated by soft light | Dark outlines around everything, so it reads as a comic |
| Light | Milky and gentle, with soft shadow in every corner | Sun patches turn flat yellow on the mat and desk |
| Surfaces | Look hand-painted: knitting, embroidery, wood grain | Mostly one flat colour per object |
| Fullness | 40 or more small things in one view | 23 things in the whole room |
| Mood | Day, sunset and candle-lit evening | One time of day |
| Placing | Yarn inside a basket, brushes in a cup, clothes in piles | One layer only. Nothing goes on or inside another thing |
| Furniture | Drawers and shelves full of things | The desk drawers, bottom wardrobe drawer and basket are only decoration |
| Camera | Goes close to small things | Six fixed viewpoints, and you can only turn your head a little |

Two more things you would only notice later: **refreshing the page loses everything**, and **the project has no undo history**, so a bad change today can't be rolled back.

### The first win is almost free

The first version had a "Soft outlines" switch in its `?` menu. Compare the same room with it on and off:

- With outlines: [look-now-outlines-on.jpg](previews/look-now-outlines-on.jpg)
- Without: [look-outlines-off.jpg](previews/look-outlines-off.jpg)

## Lessons from Camper Van's reviews

I read the Steam page, two full reviews and part of a third. I have not played it, so correct me if you have.

- Reviewers liked that it has no timer and no way to fail, and that the objects tell the story. **We keep both.**
- One reviewer found the camera slow and annoying, and found it easy to turn an object too far. **We make these two things better than the original.**
- Another found it repetitive, with little challenge or reward. **So our objects do small things** (the fan spins, the radio plays), and each finished room leaves a memory.

## How we make the art

This was the biggest choice in the plan. **Decided: B, Blender.**

| Way | Good | Not so good |
| --- | --- | --- |
| **A. Keep drawing everything in code** (today's way) | Free, tiny download | Soft shapes like cushions and folded cloth stay stiff. The soft corner shadows are very hard to get |
| **B. Blender, which I operate for you** | Free. Rounder shapes, painted surfaces, and light calculated in advance, so it looks soft *and* runs fast | Each object takes more care |
| **C. Paid AI model generator** | Many objects quickly | Costs money, and styles often don't match each other. Could help later with background things |

You don't need to learn Blender. You look at pictures and tell me what feels wrong.

**Why not Unity?** They do different jobs. Blender is the *workshop* where objects are made. Unity is a *stage* where a game runs, and we already have a stage that works in the browser. Moving to Unity would mean rebuilding everything that already works, a bigger download for players, and we would still need Blender for the objects.

## The stages

Each stage ends with something you can play or look at, and **you decide** whether we go on.

### Stage 0 · Safety net *(small)*

Start a version history, so any change can be undone.

**Done when:** today's prototype is saved as version 1 and we can return to it.

### Stage 1 · Look test *(medium)*

Make **only the desk and window corner** look finished. Nothing else yet.

1. Without installing anything: outlines off, calmer sunlight, softer and creamier colours.
2. With Blender: the desk, stool, curtain and about six small things, with rounder shapes, painted surfaces and soft corner shadows.
3. The same corner twice: morning sun, and evening with a warm lamp.

**You decide:** put it beside your screenshots. Is this the feeling you want?
**Why first:** if we can't reach the look in one corner, it's better to know before making sixty objects.

### Stage 2 · Hands and camera *(large)*

Make placing things as satisfying as it looks.

- Put things **on** things: a shirt on a pile, a clock on a book.
- Put things **in** things: pencils in the cup, socks in the basket, letters in the desk drawer.
- Hang things on the wall: the kite, the calendar, a photo.
- Every drawer and basket that looks like it opens, opens.
- Move the camera freely, and double-click (or double-tap) anything to go close.
- Turn things one clear step at a time. Undo the last move.
- When something doesn't fit, it turns a soft red *before* you let go.
- The room saves by itself.

**You decide:** ask one person who has never seen it to unpack a box. Do they need help?

### Stage 3 · Fill the room *(large)*

Go from 32 things to about 60, in small groups that each tell part of the story.

| Box | Ideas |
| --- | --- |
| Clothes | School uniform, sarong, batik shirt, school hat, sandals, socks |
| Bed and night | Bunny, bolster, blankets, night lamp, story book |
| School | Bag, books, pencils, ruler, globe, drawing pinned to the wall |
| Play | Congklak board, marbles in a jar, spinning top, kite, toy bus, small wayang puppet |
| From the kitchen | Enamel mug (a green speckled one is ready in commit `54eeee7`), thermos, a biscuit tin that really holds sewing things |
| Memories | Family photos, clay piggy bank, cassette radio, Mom's letters |

The room is a little too small for all of it. That gentle squeeze **is** the puzzle, and there is no losing: things can also go under the bed or on top of the wardrobe.

You can also change the wall colour, the curtains and the bed cover.

**You decide:** which objects are true to *your* memory? This is where you know more than I do.

### Stage 4 · Life and sound *(medium)*

- Real sounds: cloth, wood, tin, paper.
- Outside sounds such as birds, a passing seller, evening insects. (Quiet music is in: `src/sound/music.js`.)
- Small surprises: the fan spins, the radio plays, tea steams, the lamp makes the evening.
- A photo mode, and an ending where the memory depends on how you arranged the room.

**You decide:** play with headphones for ten minutes. Do you want to stay?

### Stage 5 · Test with people *(small)*

- Watch three to five people play without helping them. Write down where they stop.
- Try it on an ordinary laptop, a real phone and a real tablet, not only your M4 MacBook Pro.
- Put a private preview on OpenGame. Publish only when you say so.

**After this** we make a second room. Only then can we say honestly how many rooms the full game should have.

## Your job: director

You never need the technical word. Say what you see, what you want instead, and what to keep. For example:

> The pillow looks like a stone. I want it to look like you could sink into it. Keep the colour.

> When I put the book on the shelf I can't tell where it will land. Show me before I let go.

> Here is a photo of my real childhood desk. Make ours feel like this.

Photos of real objects from the 1990s would help more than anything else.

## Eight new words

| Word | Meaning |
| --- | --- |
| **Vertical slice** | One small part of the game, finished completely |
| **Baked light** | Light and shadow calculated once in advance and painted onto the room. Soft and fast |
| **Draw call** | One "please draw this" order to the graphics chip. Fewer is smoother |
| **Texture** | The painted picture on an object's surface, such as wood grain or cloth |
| **Shader** | The rule for how light behaves on a surface: cloth glows, glaze shines |
| **Asset** | Anything we make for the game: a model, a sound, a picture |
| **Container** | An object that can hold other objects, like a basket |
| **Playtest** | Watching someone else play, without helping |

The words from [GUIDE.md](GUIDE.md) still apply.

## What we are not doing now

- More rooms, a story map or multiplayer.
- Moving the big furniture. The soft light is calculated for where it stands.
- A separate app for the App Store or Play Store. Phones and tablets play in their browser.
- Moving to Unity (see "Why not Unity?" above).

---

## Notes for the builder

*You can skip this part. It is for me, or anyone who continues the work.*

**Baseline, measured 25 December 2026** with `npm run bench` on an Apple M4 at 1748×983: 59.5 FPS average (the screen's limit), 16.8 ms at p99, 57 draw calls, 60,724 triangles. The built game is about 0.7 MB. An M4 is well above an average laptop, so this does not prove low-end performance.

**OpenGame thresholds that produce warnings:** under 45 FPS median at 1080p on its test GPU, over 50 MiB before the first playable frame, over 10 s to playable, over 1.2 GiB peak memory. A game with no frame after 30 s fails.

**Our starting budgets (my call, revisit after Stage 1):** first download 10 MB, 100 draw calls, 200k triangles. 60 FPS on an integrated-graphics laptop at 1080p, 60 FPS on a recent phone and never under 30 on an older one. Lowered on 26 December, when phones and tablets joined the goal.

**Before Stage 2 adds items:**
- Done on 26 December: the big `main.js` is split into folders by subject (`src/`). The map is in the design system.
- Items are identified by their position in an array (`layouts[i]`, `landings[t.index]`; since 26 December what an item likes and how it sounds is on the item itself). Adding one in the middle breaks the rest. Move everything about an item into one record with a named id: box, size, allowed surfaces, whether it stacks, holds or hangs.
- `checks/verify.mjs` clicks fixed pixel positions at 1366×768. A new camera breaks it. Use the positions reported by `roomStats()`.
- Save to `localStorage` with a version number, so old saves survive updates.

**Look:**
- Done in Stage 1 part 1: `src/look/finish.js` replaces `ink.js`. All its settings are in the `LOOK` table at the top. Outlines are now off by default and still available in the `?` menu as "Drawn outlines".
- The light curve runs inside each surface's shader (`softLight` in `src/look/finish.js`, used by `src/look/surface.js`), so the frame stays in an ordinary 8-bit picture. The corner shadow runs at half size.
- Cost, measured on the M4 at 1920×1080 with the frame limit off and the camera moving: median 2.7 to 2.8 ms before, 3.8 ms after. It still holds 60 FPS normally. **Not tested on a weak laptop.** If it struggles there, turn off the corner shadow first (`corner`), then lower the resolution. 
- Still an option if weak devices need it: bake the fixed room in Blender for day and evening, and blend between the two. Doors and drawers move, so bake them separately. Movable things get baked corner shading of their own, plus light sampled from where they stand. Keep one live shadow for the thing in your hand.
- Wall, curtain and cover colours are multiplied with the baked light, so changing them needs no new bake.
- Fixed: the curtain hem cut into the window sill, the bed cover cut into the bed frame, and the gap between a pair of shoes or socks could not be clicked.
- Zoom currently narrows the lens (21° to 62°) instead of moving closer. Replace it with a real camera move that stops at walls and furniture.

**Assets:**
- Objects are written as Python in `blender/` and built with `sh blender/all.sh`, or `sh blender/all.sh desk fan` for a few. Blender 5.3.1 is at `/Applications/Blender.app`. Set `KK_PORTRAIT=<folder>` to also get a picture of each.
- `blender/kit.py` holds the shapes and the paint. Each object becomes one mesh with one painted picture that already contains its corner shade. No outside textures are used.
- Each point carries `_finish`: above 0 is polish, below 0 is fibre, and -1 is cloth thin enough for daylight. `src/look/surface.js` reads it for the window reflection, the fuzz and the glow. Objects drawn in code get brush strokes there too.
- Made in Blender so far: all the furniture (bed, wardrobe with its drawers and basket, desk with its drawers, bookcase, stool, curtains, lamp, the cardboard boxes), the bedding, and the things in the boxes. Still drawn in code: the kite and the calendar.
- `blender/pack.py` runs last and stores points with fewer digits, which saves about 30%. `src/core/models.js` turns them back into metres.
- Blender's graphics-chip mode spent minutes on setup, so baking uses the processor.

**Morning and evening:** one number, `mood.dusk` in `src/look/surface.js`, blends everything. The lamp's light is worked out in the surface shader and throws no shadow.

**Phone, tablet and weak devices:**
- `src/core/quality.js` picks the starting level before the first frame. If a device stays above 21 ms a frame, it first drops the corner shadow, then the resolution, and goes back up if that did not help.
- Nothing is redrawn while the room sits still, to save battery.
- Phones play sideways. Held upright, a phone shows a card asking to be turned. Tablets work either way, and upright the main view slides sideways instead of turning.
- One finger moves things and never moves the camera. Two fingers look around and pinch to zoom, also with an item in hand.
- A held item floats 58 px above the finger. A tap with a second finger, or the Turn button, turns it.
- Not checked: real Safari on an iPhone (memory, sound, speed) and a real Android phone. Chrome's phone mode does not show those problems.

**Measured again later on 26 December 2026**, with every drawer, the basket, the bookcase, the separate books and the music: a steady 60 FPS at 1920×1080 with everything unpacked, also with the processor slowed four times. 81 draw calls, 190,714 triangles, 8.9 MB. Triangles are close to the budget of 200,000.

**Measured 26 December 2026** on the M4 at 1920×1080. With the boxes closed and no frame limit: median 2.7 to 2.9 ms for version 1 and 3.7 to 3.8 ms now. With everything on the floor and the camera moving: 6.4 ms with no limit, and a steady 60 FPS with the normal limit, also with the processor slowed 4 times. That view uses 68 draw calls and 170,000 triangles, close to the budget of 200,000, so Stage 3 needs lighter versions of small objects before it adds many more. The whole download is 6.4 MB.

**Sources:** [Steam page](https://store.steampowered.com/app/2843190/Camper_Van_Make_it_Home/) · [GamesCreed review](https://www.gamescreed.com/reviews/camper-van-make-it-home-review) · [Phenixx Gaming review](https://web.phenixxgaming.com/2025/06/20/camper-van-make-it-home-pc-review) · [PC Gamer on the demo](https://pcgamer.com/games/sim/this-van-life-themed-unpacking-game-promised-me-pure-relaxation-but-i-got-so-angry-about-a-paella-pan-it-kept-me-up-at-night) (partly readable) · [OpenGame limits](https://docs.opengame.io/reference/limits)
