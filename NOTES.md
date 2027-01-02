# LIA — Life in Albums · Project notes

The official title is **Life in Albums**. Use **LIA** for the short title and `lifeinalbums.lol` for the game domain. Both builds and the character references use this name. Existing saves retain their original keys. See [AGENTS.md](AGENTS.md) for the naming guide and the story preview section below for the current build.

Updated 29 December 2026. To continue, in the same session or a new one in this folder, type:

> Read NOTES.md and continue

[PLAN.md](PLAN.md) has the whole plan. This file only has the work in progress.

## The foundation

The Yogyakarta room is the playable prototype. Sign up and the later chapters have yet to be built.

The [Character Bible](docs/characters/README.md) holds the family timeline, twenty-one reference sheets and proposed album moments for 30 chapters. It contains spoilers. Keep Lia's face out of view. Use Seo-jun's front view for his centre part and two curls down to the brows, including at the wedding. Compare the same year on the front and album sheets before drawing a new pose.

Only the 1995 print is in the game download. Open [Lia’s eight ages](docs/characters/lia.html) and switch between colour and silhouette. The viewer lines up her feet and proposes a common adult height from 18. Use [the hair study](docs/characters/lia.html#2006-rambut) for the different buns at 18, 23 and 30. Compare [nine outfits](docs/characters/lia-busana.html) with Lia wearing them, including both 2016 chapters. The borrowed sweater keeps its repair on the wearer’s right cuff. In [three scenes](docs/characters/lia.html#gerak), Lia sketches her father’s chair, unrolls a plan and reads with her daughter. The [family album](docs/characters/album.html) previews eight prints from six chapters, with proposed notes on the back. Open the overview to check the small prints. The sewing scene comes before the last bedtime scene. These proportions are for the illustrations only. Open [Seo-jun's studies](docs/characters/turnaround.html#tubuh) locally to compare his head angles, expressions and full-length poses at 25. Compare [six outfits](docs/characters/turnaround.html#busana) from 2011 to 2025. Review the camera hardware across both years. Dad took the photo at the sewing table in the old house before the move. Mom enclosed the print with her letter dated 16 July. Only take a picture of the new bedroom after the player arranges it. In 2025 the second repair takes place in the living room before the child moves into her own room.

Everything is saved online at https://github.com/marioprasetyo/kotak-kardus. Anyone may look and learn from it, nobody but you may earn money with it.

## Done and saved

- Sneakers and sandals are a real left and right pair.
- The bed, wardrobe, desk, cardboard boxes, bookcase and books are made in Blender and in the game.
- Drag and drop: things follow the pointer, slide around each other, squash when they land, glow under the pointer, and turn red when they do not fit.
- All words in the game are English: letter, calendar. The letter sits on its ruled lines.

Your feedback of 26 December, all in the game:

| You asked | How it works now |
| --- | --- |
| Shirts and books can be stacked | Point anywhere at a shirt or a book to put another one on top. Pick up the lowest one to carry the whole pile |
| Desk drawers and the wardrobe all open | Two desk drawers, two wardrobe drawers and both doors. Click to open. When you carry something there they open by themselves and close again after the drop |
| Pull out the basket and put things in it | It slides forward like a drawer and holds small things |
| Books one by one in a bookcase | Seven separate books and a bookcase above the bed. They stand side by side. The Turn button lays one down |
| Sort the books in the bookcase | Hold a book over the row and the others slide aside, so it goes between any two. Take one out and put it somewhere else to sort by colour or size. The camera stays close for 2.6 seconds, so you can take the next one |
| Music | A calm tune of our own, written in code (`src/sound/music.js`). Music button or the M key. The choice is remembered |
| Zoom to the wardrobe while dragging, and back by itself | One smooth move closer, then the camera holds completely still until you drop the item, and returns to where it was. The same for the bookcase |
| The box did not look joined | Walls and flaps are one folded sheet now. The long flaps open first, then the short ones |
| The shadow by the bed was cut off | Shadows cover the whole room, by day and in the evening |
| No names on the boxes | Plain cardboard with tape and two arrows |
| Things overlapped in and around the boxes | The boxes stand further from the bed, tall things are packed smaller, and the letter lies under the flaps. `node checks/overlap.mjs` measures it |

## The empty room

You asked for a room that starts bare, so you make the bed yourself and hang everything up.

- The bed starts as a bare striped mattress. A fifth box stands on it.
- Pillow and bolster come new in flat vacuum plastic. Tap one, swipe along its red strip, and it puffs up.
- Three folded covers: drop each on the pillow, the bolster or the bed. Things already lying on the bed hop up while the cover slides under them.
- The kite and the calendar are in the box too, and hang on any free wall. The lamp is in the shoe box. Its light comes from wherever you put it.
- Big furniture, curtains and rug stay where they are.
- A swipe over a box's tape may start next to the box. A tablet shows a little more of the room, so the bed and the last box fit.

The child's own mug came with the diary in the toy box: sky blue, with the toy bunny painted on it (one ear up, one hanging, a red bow), daisies all round, and a yellow rim and handle. It clinks when you put it on something hard. It is drawn 1.6 times its real size, so it holds its own beside the duck and the bus. (An older version, a green speckled enamel mug, is kept in commit `54eeee7` for the kitchen in PLAN.md.)

There are 32 things in 5 boxes. Open any box first and choose **Dad’s photo** in the letter. Turn it over to read the note. **Frame on desk** adds a movable Blender frame outside the score. Pick it up and choose **Look closer** to read it again. Repacking returns the print to the letter.

## Lia’s album

Closing Mom’s first letter unlocks the green book icon beside the chapter title. Tap a photo in the album to open a large preview. The taped prints stay still. In the preview, the letter or the desk frame, move the pointer or slide a finger to tilt the photo. Tap the photo or choose **Turn over** to read it. Back or Escape returns to the previous view. With reduced motion the note appears instantly. Dad’s print goes on the left even if the player leaves it in the letter. The right page stays empty until the player finishes the room and chooses **Add to album**. The saved photo uses the player’s view and the memory from that moment.

**Keep decorating** leaves the print alone. **Finish decorating** followed by **Replace album photo** updates it. Repacking or reloading keeps the album in this browser. The album stores one JPEG and its note per saved room in local storage. If storage is blocked or full the page lasts for this visit and says so. The playable layout is stored separately.

## Finishing a room

While decorating, there are no counts, points or stars. Once the boxes are gone and everything has a place, choose **Finish decorating**. Each belonging in a suitable place earns one point in this arrangement. Dad’s optional photo is a keepsake and never affects the score. Finishing earns one star, then each eighth of the belongings in suitable places adds half a star. Only a perfect arrangement earns five.

Choose **A little hint** on a result below five for one memory from Lia. **Keep decorating** lets you try another arrangement. The chapter best stays in this browser, separate from your album photo and the room save. A different number of belongings starts its own record. This room has 32 playable belongings. Tests also cover the planned 54. Six of the 22 extra items have initial Blender studies. They stay out of the shipped download until the larger inventory and existing saves work together.

### School clothes study

The striped shirt, patched shorts, jeans, white socks, undershirt and folded briefs share the clothing tools used in this room. To inspect them in a separate folder, set `KK_OUT` to that folder and run Blender in the background with `-b -P blender/build.py -- schoolwear --portrait "$KK_OUT"`. The portrait spreads out the models after export. The striped shirt has a folded form and a hanging form with the same four stripes and flower pocket.

## Save and continue

The Yogyakarta room resumes automatically in the same browser profile and on the same site. Leave the page after an item lands or a carton finishes emptying. A reload during a move uses the last settled room. Opening positions for manually operated drawers, both doors and the basket are remembered. Auto-closing drawers return closed. The room keeps the time of day, clothing forms, book stacks, bedding, the optional frame and completion. The score stays hidden until you finish again. The camera starts at the room view.

Undo and redo sit at the bottom left. Ctrl or Command with Z undoes the last change. Add Shift to redo. Up to forty steps are available during the current visit, including unpacking and repacking. The next placement clears redo. The album stays separate. Local storage keeps a current save and a previous one, with validation before restoring. A stale tab will warn rather than write over another tab's changes. Check the help panel for save status. No accounts or cross-device sync.

## The design system

The level of this room is written down, so every next room, item and story can match it. It is a skill: any Claude that works in this folder finds it by itself.

- It lives in [.claude/skills/kotak-kardus-design-system](.claude/skills/kotak-kardus-design-system/SKILL.md): the standard on one page, then pages for look, play, space, speed, recipes and a map of the code, with six pictures of the approved room.
- `node checks/show.mjs "Clock"` makes one sheet of pictures of any thing: in its box, on the floor, in the hand, on the desk, in the evening, on a phone.
- `npm run quality` checks everything, about 6 minutes. `npm run quality quick` takes about half a minute. New things it measures: how sharp and how heavy every object is, whether things land inside each other, whether things share space in a box, and whether the light and colours drifted from the approved look.

## The code has its own folders now

You asked for the code to be grouped by subject, so any agent who adds something knows where it belongs. The game looks and plays exactly as before.

| Folder in `src/` | What is in it |
| --- | --- |
| `items` | The things you unpack: toys, clothes, study, bedding, decoration |
| `room` | The bedroom: walls, furniture, places, doors and drawers |
| `unpacking` | Boxes, tape, letter, vacuum packs |
| `hand` | Picking up, carrying, landing, mouse, finger, keyboard |
| `camera` | Views, and coming closer to the wardrobe and the bookcase |
| `look` | Surfaces, light, shadow, colour |
| `sound` | Music and the sounds of things |
| `screens` | Words, buttons, stars, the last page |
| `core` | The ground everything stands on |

The one big file of more than 2,000 lines is now many small ones, none longer than 300. The full map, with "you want to change this, go there", is in the design system ([map.md](.claude/skills/kotak-kardus-design-system/references/map.md)). `node checks/code.mjs` keeps it in order and is part of `npm run quality`.

## Versions, tests and going online

- `main` is the golden branch: it always works. New work goes on a branch like `release/v1.2.0` and comes back through one pull request.
- The test comes before the code. The tests must cover at least 95% of the game’s lines.
- GitHub runs the tests for every pull request and writes the result under it. A release branch updates staging. Merging that tested tree into main updates the public game.
- The rules, step by step: [CONTRIBUTING.md](CONTRIBUTING.md).

## What comes next

1. The room is full. Make it lighter before the next item, however small: triangles are at 95% (189,297 of 200,000), and a picture that redraws the shadows is heavy (567,835; steady 60 FPS on an M4, unknown on a weak laptop). The order is in the design system, under "Making room".
2. Then new items, one at a time.
3. A second room needs an invisible step first: the description of this room moves out of the engine into its own file, and rooms load one at a time.

## Not checked yet

- Nobody has listened to the music, or to the new sounds of tearing, puffing up and cloth. They were only measured.
- A real phone or tablet, Safari, a weak laptop.

## For the builder

- Numbers the furniture must keep, because placing depends on them: the `surfaces` and `obstacles` tables in `src/room/places.js`. Hinges: left door `(.81, 0, .713)`, right door `(2.561, 0, .713)`, drawer `(1.68, .405, .696)`, bottom drawer `(1.68, .221, .696)`, basket `(2.24, .562, .392)`, desk drawers `(-.748 and -.152, .678, .645)`. Everything that opens is in `src/room/openers.js`. Box flaps: sides `(±.361, .3565, 0)`, lids `(0, .366, ±.268)`, the same numbers as in `blender/carton.py`; how far they turn is `FLAPS` in `src/unpacking/cartons.js`.
- Model names: `bed`, `blanket`, `wardrobe`, `doorLeft`, `doorRight`, `drawer`, `drawerLow`, `basket`, `deskDrawer`, `book0` to `book6`, `cartonBody`, `cartonSideLeft`, `cartonSideRight`, `cartonLidBack`, `cartonLidFront`.
- Build in Blender: `KK_THREADS=5 sh blender/all.sh bed wardrobe`. Two at a time, about a minute each.
- Tests: `npm test` for the rules, `npm run coverage` for everything that can be played without a screen, then `node checks/` with `verify.mjs` (the whole game), `drag.mjs`, `closeup.mjs` (the camera must not move while you carry), `touch.mjs`, `music.mjs`, `overlap.mjs` (run it after moving a box, a bed or anything packed), `bed.mjs` (packs, covers, walls, lamp), `late.mjs` (nothing may be prepared by the graphics card after loading, because that freezes the picture), and `full.mjs` for speed, alone. Run `closeup.mjs` alone too: with other tests beside it, it can fail because the computer is busy.
- Lights: `fitShadow` in `src/look/lights.js` fits each light's shadow to the room. `eaves` in `src/room/bedroom.js` is an invisible board that keeps the sun from coming in over the back wall.
- `roomPoint(x, y, z)` in the browser gives the place on the screen of a point in the room.
- `checks/verify.mjs` clicks fixed positions at 1366×768. If a landing rule changes, use positions from `roomStats()`.
- Budgets: 10 MB download, 100 draw calls, 200,000 triangles, 60 FPS. Now: 9.05 MB, 62 draw calls and 189,297 triangles while nothing changes, and 192 and 567,835 in a picture that also redraws the shadows. **Nearly full, so the next group of items needs room made first** (the list is in the design system's speed page). An earlier note gave 194,000 as the most for any picture; that left out the shadows.
- Finger check: `node checks/touch.mjs`. Close pictures of everything: `node checks/items.mjs label`. Both need the game running at http://127.0.0.1:5173 and save pictures in `/tmp` (or `OUT=folder`).
- Never tested: a real phone or tablet, Safari, a weak laptop.

## Live story · 31 December 2026

The 54-item version is live at [lifeinalbums.lol](https://lifeinalbums.lol/). It has seven boxes, the opening film, sketchbook and Google or guest choice. Use `npm run dev:story` for local play. Only chapter 1 is open. The hosted database has both migrations, 30 chapters and private album storage. [Save setup and tests](supabase/README.md) cover the separate story build. The production login test stops at Google. Real account sign-in and cloud recovery on a second device still need a player test.

The initial production launch used a direct upload. Automatic updates use GitHub Actions and the owner-approved merge process in CONTRIBUTING.md. Staging runs on life-in-albums-staging with local guest saves only. Production runs on life-in-albums with Google and guest options. The older default Wrangler file targets a different Worker.

Use npm run build:story and node story/checks/assets.mjs before pushing. Check the staged game in a browser before promoting it. The production login test is node --env-file=.env.local story/checks/google.mjs.

## Sketchbook · v1.3.1

The story sketchbook pulls back before opening in portrait so the whole cover, spine and both pages fit. Tap either page or swipe to focus it. Full book restores the overview. Landscape always shows both pages. The view and touch gestures are in story/src/journey/book.js. Rotating keeps the current chapter group, including mid-turn. Only My First Room is playable.

Run node story/checks/sketchbook.mjs against the built story preview on port 5193. It checks eight screen sizes, moving cover bounds, one-finger swipes, touch targets, rotation, quick repeat input, keyboard controls, reduced motion and locked chapters. The release workflow runs it before publishing. The story journey check covers all 29 locked chapters and returning to a saved room. The end of the chapter has its own check, story/checks/endbook.mjs. It reads the source files, so run it against npm run dev:story, and alone: beside other tests it can run out of time. Physical iPhone, Android and tablet checks still need a device pass.

## Help that stays out of the way · v1.4.0

The line of help used to lie over the small things at the front of the carpet, and over the Cut tape button. It now sits at the top, between the title and the round buttons, on every screen. It moves to the bottom only while the thing in your hand is behind it. It goes away once you have done what it says, and what you have done once is not explained again.

Once every box is empty, the help window offers **Find a loose item**. The camera comes close to one thing that has no place yet: something untouched, then a pack that is still closed, then a cover that is not on. It hops, glows and is named. Asking again shows another one. There is no count, and the player decides where it goes. Shoes put on the floor on purpose are left alone.

Run node story/checks/help.mjs against the built story preview on port 5193 (a minute and a half, five screens, all 54 things once). Give it a name of a screen, like phone, to check only that one. The older room checks the same in `checks/verify.mjs`.

## Bunny’s promise · v1.5.0

At the end of My First Room, Lia remembers her promise from the film if Bunny is on the stool by the window. On the bed she remembers Mom’s letter about sharing her pillow. Anywhere else, she tells Bunny her plans. View result uses Bunny’s current place. The album keeps its own photo and words, including older notes, until the player chooses Replace album photo. The stool and bed still earn the same point.

Run node story/checks/endbook.mjs against npm run dev:story on port 5192, alone. It checks all three endings, the back of the saved print, an older caption, replacing the photo and returning after a reload. Next comes a private study for Chapter 02. Keep it locked in the game. Real phones, Safari and restoring an album on another device still need a player test.
