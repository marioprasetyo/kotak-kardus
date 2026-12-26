# Recipes

For every recipe: look at `pictures/`, read the matching page, do the steps in order, and finish with "Finished means" in SKILL.md. Items are the bricks, a room is a wall of them; a wall cannot be better than its bricks.

## Before any recipe

Be on a `release/v…` branch, not on `main`, and write the test before the code (CONTRIBUTING.md).

## Is there room?

Run `npm run quality` once on the untouched game and note the budget lines. If one says `FULL`, choose from "Making room" in speed.md the row that helps that budget, and do that first. `npm run quality play` is enough between the two changes; one complete run at the end covers both. Tell the owner in one sentence why ("The room is full, so I am making it lighter before adding the radio. It will look the same").

## A new item

1. **Know it.** What is it, whose was it, what year, what does it do when touched? Ask the owner for a photo when it comes from their memory. Otherwise study real ones.
2. **Model it.** `blender/<name>.py` with a function `<name>()`, written like `clock.py`. Add the name to `blender/all.sh` and to `names` in `core/models.js`. Build it with a portrait. Compare the portrait with a photo: can you name the object at the size of a thumbnail? Repeat until yes; three rounds is normal.
3. **Measure it.** `node checks/audit.mjs list` prints triangles, sharpness and size, handles included. Compare them with the size table in look.md.
4. **Declare it** at the end of `decor()` in `items/decor.js`, whatever it is: items are found by number, so a new one must be the last (map.md, "Couplings").

   ```js
   function radio(scene) {
     const obj = group(scene)
     model(obj, 'radio')
     batch(obj)
     // half width, half depth, grip height, weight
     return { obj, name: 'Radio', kind: 'study', size: [0.165, 0.06, 0.115, 30], boxId: 2 } // a box with space left (space.md)
   }
   // in decor(): const things = [kite(scene), calendars(scene), deskLamp(scene), mug(scene), radio(scene)]
   ```

   Pick a `kind` that already exists when its favourite places fit. One item that differs gets its own `likes: [TABLE, STOOL]`. It decides the stars, and for some the button that puts it away in one press:

   | Kind | Button | Star on |
   | --- | --- | --- |
   | `clothes` | Hang, Fold | rail, drawers, shelves |
   | `socks` | Put in drawer | drawers, shelves, basket |
   | `shoes` | Put on shelf | shelves, wardrobe floor, floor |
   | `study`, also for household things | only for books | desk, wardrobe floor, stool, shelves, bookcase |
   | `decor` with `wall: true` | Hang | walls |
   | `lamp`, `bedding`, `linen` | its own | see `items/kinds.js` |
   | `toy` | none | its own `likes` |

   Items without a button are placed by tapping: tap the item, tap the place. The F key puts `study` things in a drawer when they fit. A new kind is one line in `KINDS` (`items/kinds.js`); its one-press button is `quickHome` in `hand/quick.js`.
5. **Pack it.** Add a row at the end of `layouts` and of `landings` in `unpacking/packing.js` (space.md). `node checks/overlap.mjs`, `node checks/landed.mjs`.
6. **Let it be used.** A tap picks it up, as with everything. If it has a sound or a trick of its own (about one thing in five), that happens as it lands: give it a `voice`, as the bunny mug has (at most half a second; anything longer is a new sound in `sound/sounds.js`). Then place it in `checks/verify.mjs` (add it to a `play([...])` list there).
7. **Look at it:** `node checks/show.mjs "Radio"` makes one sheet of it in its box, on the floor, in the hand, on the desk, in the evening and on a phone. Ask of every picture: would I see that this one came later? White things need the evening picture most, because they turn grey first.

A book takes less: one more name in `items/study.js`, cover art in `look/art.js` with its own `generator(seed)`.

A garment has two shapes, `flat` and `hung`. A thing for the wall too, with `wall: true` and `face`. A thing with another thing inside or over it: see `items/bedding.js`.

## New furniture

1. Model with moving parts as separate pieces (`piece(name, pivot)`), pivot on the hinge or rail.
2. Its name goes in `blender/all.sh`, in `names` in `core/models.js` and in `KIND` in `checks/audit.mjs`. Place it in `room/bedroom.js`; that function hands its moving parts to `world.js`, where every other file finds them. Keep at least .7 m of free floor in front of doors and drawers, and keep the window and the landing area visible from the first view.
3. In `room/places.js`: `surfaces` for every place to put things, `ceilings` for closed ones, `obstacles` for what stands on the floor. The walls must stay the last entries, because every number from `WALL` up counts as a wall: put new surfaces just before them, raise `WALL` in `room/zones.js` by as many, and correct the wall numbers in `checks/verify.mjs` and `checks/bed.mjs`.
4. `room/openers.js` for what moves (`swings` or `slides`), for storage an entry in `PLACES` and its area in `furniture()`, both in `camera/closeup.js`, so the camera comes closer.
5. Fill it completely with the largest things that fit, close every door, open it again: nothing pokes through.

## A new box

1. One row in `BOXES` in `unpacking/cartons.js`: `[x, z, yaw, y]`. All flaps must open freely (space.md).
2. Its items need `layouts` and `landings`. Between 4 and 10 items, with one story: "the things from your desk".
3. The dots in `index.html` (one per box) and the box positions in the checks (map.md).

## A new mechanic

1. Write one sentence: the player does *this real thing*, sees *this*, hears *this*. If the sentence needs "and then" twice, it is two mechanics.
2. Look in the table in play.md for one that is nearly the same, and extend that.
3. Make the moment first with one object, and show the owner a few pictures of it before using it widely.
4. Then: swipe or drag, tap, button, key, reduced motion, repack, hint, one help sentence, one check in `checks/`, written first and seen failing, **with its line in `checks/quality.mjs` and `checks/coverage.mjs`, or it never runs**, one line in the table in play.md. Its code gets its own file in the folder of its subject, with a `tick...` when it moves, and undoes itself in `startOver()` (`start.js`).

## A new room

The game holds exactly one room today: `world.js` builds it once, and other files take their parts from there. **The first room after this one therefore starts with an invisible step.** Do not copy the files of this room and do not squeeze a second room into the same scene.

1. **Room as data (no visible change).** Gather everything that describes this room in `rooms/bedroom.js`: colours and shell, window and view, furniture (`room/bedroom.js`), places (`room/zones.js`, `room/places.js`), what opens (`room/openers.js`), boxes and packing (`BOXES`, `layouts`, `landings`), the list of items, `views` and `PLACES` (`camera/`), models to load, the letter and the memory line, and the shader numbers for window and bounce light (`look/surface.js`). The rules (`hand/`, `core/`, `look/`, `unpacking/opening.js`) stay and are handed a room. Replace numbers in lists by names. `npm run quality` must pass with the same saved look before and after. Commit.
2. **One room at a time.** Load a room's own files when it opens, dispose of its geometry, pictures and shadow maps when it closes. Each room has its own budget (speed.md). Moving between rooms goes through a closed box or a door, never a loading bar in the middle of play.
3. **Remember.** Save where things are per room in `localStorage` before a second room exists; otherwise leaving a room destroys it.
4. **Design on paper with the owner:** place, year, who lives there, which one emotion, the main colour, where the light comes from, and one new mechanic at most. A full room has 5 to 8 pieces of furniture, 3 to 5 boxes and 20 to 35 items. A small one (a kitchen corner, a train compartment) has 2 to 4, 1 or 2 boxes and 6 to 12 items; it needs the same steps. Show one picture of the empty room before modelling items.
5. **Same family, own face.** Same toolkit, shader, shadow recipe and grade. What changes: wall and floor colour, window, view outside, daylight direction. The accent colours of things you hold stay in the palette.
6. Furniture first, then boxes, then items, each with its own recipe. The room starts bare.
7. Save its own numbers for `checks/look.mjs`, and let the checks run for both rooms. Then the 10 MB in `checks/audit.mjs` counts what the first room loads, and each later room gets its own line of 5 MB.

## Story

Told by things, not by text.

- One letter per room, from the person who packed the boxes, and one memory line when everything has a place. Nothing else to read, except what is printed on objects.
- Every room has one object that comes back from an earlier room, changed: the bunny is older, the diary has more pages.
- Each box has a small idea a player can discover: who packed it, what was forgotten, what does not belong.
- Real daily life of the place and year. Check facts (brands, school uniforms, plugs, calendars). Invented brands only.
- No sad surprise without a warm answer to it. No quiz, no choices to get wrong.
- The story belongs to the owner. Offer two or three short ideas, mark drafts as drafts, and never put invented memories in the game as if they were theirs.
