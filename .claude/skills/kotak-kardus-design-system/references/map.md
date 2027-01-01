# Map: what lives where

The code is in `src/`, one folder per subject. Every file starts with a line that says what it is for. Paths on these pages are inside `src/` unless they start with another folder.

## You want to change... go to

| You want to | Go to | And also |
| --- | --- | --- |
| Add an item | **the end of `decor()` in `items/decor.js`, whatever it is.** Items are found by number, so a new one must be the last of all | its name in `core/models.js`, its rows in `unpacking/packing.js`. Every step: recipes.md |
| Change an item that exists | the file it is in: `items/toys.js`, `items/clothes.js`, `items/study.js`, `items/bedding.js`, `items/decor.js` | |
| Say which places an item likes, or which button it gets | `items/kinds.js` (one line per kind); `likes` on the item for an exception | `screens/actions.js` only for a new button |
| Give an item its own small sound | `voice` on the item | how it plays: `sound/sounds.js` |
| Change how an item lies in its box or tumbles out | `unpacking/packing.js`: `layouts`, `landings` | |
| Add or move a box | `BOXES` in `unpacking/cartons.js` | the tests that hold box positions (below) |
| Add furniture or change walls, window, floor | `room/bedroom.js` | moving parts are handed on in `world.js`; then `room/zones.js`, `room/places.js` |
| Make a new place to put things | a number in `room/zones.js`, its position in `room/places.js` | `hand/storage.js` when it is closed or narrow |
| Make something open and close | `room/openers.js` | its words under the pointer: `hand/input.js` |
| Change how fast doors and drawers move | `tickOpeners` in `room/openers.js` | not the `a` in `game.js`: the camera uses that too |
| Bring the camera closer at a piece of furniture | `camera/closeup.js`: an entry in `PLACES` **and** its area in `furniture()` | |
| Change the views, the lens, looking around | `camera/camera.js` | |
| Change how things follow, lean, fall or bounce | `hand/hold.js`, `hand/moving.js` | springs: `core/feel.js` |
| Change where a held thing may land | `hand/landing.js` and the file for that place | the free-spot search: `hand/place.js` |
| Read a new finger, mouse or key action | `hand/input.js`, `hand/keys.js` | |
| Change light, evening, shadows | `look/lights.js` | contact shadows: `look/shades.js` |
| Change how a material looks | `look/surface.js` | whole picture: `look/finish.js` |
| Draw a pattern or a print | `look/art.js` | |
| Add a sound | `sound/sounds.js` | the tune: `sound/music.js` |
| Change words, hints, buttons, the last page | `screens/`, `index.html` | looks: `screens/style.css`, the line of help: `screens/hint.css`. The one big button during a close-up (Cut tape, Tear open) is in `unpacking/opening.js` |
| Forget something at "Repack all boxes" | `startOver()` in `start.js` | |

A new mechanic with its own rules gets **its own file** in the folder of its subject, like `unpacking/packs.js` (tearing a pack) or `hand/covers.js` (putting on a cover).

## Every file

| Folder | File | Holds |
| --- | --- | --- |
| top | `main.js` | Can this browser play it, load the objects, start `game.js` |
| | `game.js` | The loop: one `tick...` per part, in order. Its `a` is how far doors, drawers and camera go in one frame |
| | `world.js` | Builds room, boxes and items once. The order of `items` is their number |
| | `start.js` | Everything into its box: at the start, and at "Repack all boxes" |
| | `report.js` | What the tests can ask the running game |
| `core/`: the ground. Knows nothing about rooms or items | `core/state.js` | `play` (what is going on), `motion`, `grip`, `dest`, `held` (the hand) |
| | `core/stage.js` | Renderer, scene, camera, `wake()`, `redrawShadows()` |
| | `core/page.js` | Pieces of the web page, reduced motion |
| | `core/pointer.js` | The line from the eye through the pointer |
| | `core/feel.js` | Springs. Only numbers |
| | `core/models.js` | List of object files, loading |
| | `core/quality.js` | Steps down on slow devices |
| | `core/meter.js` | Measures frame times |
| `look/`: how everything is drawn | `look/surface.js` | The one shader for all surfaces, evening and lamp values, glow under the pointer |
| | `look/shapes.js` | `model()`, `batch()`, `group()`, simple paper and cloth shapes |
| | `look/shades.js` | Contact shadows: `shade()`, all in one drawing |
| | `look/lights.js` | Sun, sky, lamp, their shadows, morning and evening |
| | `look/finish.js` | Whole-picture finish: corner shadow, tone, grade |
| | `look/picture.js` | Draws one picture, and the hidden rehearsal at the start |
| | `look/art.js` | Patterns drawn in code. Uses a fixed dice: new art gets its own `generator(seed)`, or the room changes |
| | `look/dust.js` | Puffs of dust |
| `items/`: the things you unpack | `items/toys.js` | Bunny, duck, diary, bus, clock |
| | `items/clothes.js` | Clothes, shoes, socks |
| | `items/study.js` | Fan, school bag, pencils, schoolbooks |
| | `items/bedding.js` | Pillow, bolster, covers, and how they swell and drape |
| | `items/decor.js` | Kite, calendar, lamp, bunny mug and optional frame |
| | `items/books.js` | What every book can do: stand and lie |
| | `items/kinds.js` | `KINDS`: likes, buttons and keys per kind. `matched()` checks the location, `isHome()` checks readiness |
| | `items/pose.js` | Folding, unfolding, standing up, lying down |
| | `items/stacking.js` | Which way a thing faces, its footprint, what lies on what |
| `room/`: the bedroom | `room/bedroom.js` | Walls, floor, window, furniture |
| | `room/zones.js` | The number of every place |
| | `room/places.js` | Where each place is: `surfaces`, `obstacles`, `ceilings` |
| | `room/openers.js` | Doors, drawers, basket: what opens and what must open first |
| `unpacking/`: from closed box to things on the floor | `unpacking/cartons.js` | The boxes, their places and flaps |
| | `unpacking/packing.js` | `layouts`, `landings`, packing and pouring out |
| | `unpacking/opening.js` | Come close, cut the tape, letter, empty it |
| | `unpacking/packs.js` | Tear a vacuum pack, it swells |
| `hand/`: everything your hand does | `hand/input.js` | Mouse, touch, wheel: what a press means |
| | `hand/keys.js` | Keyboard |
| | `hand/pick.js` | What is under the pointer. Skips anything see-through, like dust or glass |
| | `hand/hold.js` | Pick up, carry, turn, let go |
| | `hand/landing.js` | Where it would land: asks the next three files |
| | `hand/storage.js` | Drawers, shelves, basket, bookcase, rail |
| | `hand/walls.js` | Hang on a wall |
| | `hand/covers.js` | Put a cover on |
| | `hand/place.js` | Free-spot search. Only numbers, tested without a browser |
| | `hand/row.js` | Where a book goes in a row and who slides aside. Only numbers, tested without a browser |
| | `hand/parting.js` | Books on a shelf make way for the one in your hand |
| | `hand/moving.js` | Each frame: in the hand, in the air, wobbling |
| | `hand/resting.js` | At rest, touching down, things that hop aside |
| | `hand/quick.js` | One press puts it where it belongs |
| `camera/` | `camera/camera.js` | Views, moving between them, looking around |
| | `camera/closeup.js` | Closer to storage while carrying, and back |
| | `camera/find.js` | "Find a loose item": comes close to one thing without a place |
| `sound/` | `sound/speaker.js` | Starts sound, limiter, music switch |
| | `sound/sounds.js` | Sounds of things |
| | `sound/music.js` | The tune, as notes |
| `screens/`: words and buttons | `screens/hint.js` | The line of help: `say()`. `teach()` explains something until you have done it once |
| | `screens/seat.js` | Whether that line sits high or low. Only the rule, tested without a browser |
| | `screens/keepsake.js` | The print in the letter, the note on its back, and the optional frame |
| | `room/journal.js` | Two local save copies and stale tab protection |
| | `room/layout.js` | Capture, validate and restore the room |
| | `screens/continue.js` | Autosave, resume, undo and redo |
| | `screens/print.js` | Two-sided prints, tilt and flip for the letter, frame and enlarged album photos. Appearance in `screens/print.css` |
| | `screens/album.js` | Static album pages, the full preview, the first letter and keeping a bedroom photo on this device |
| | `screens/actions.js` | Buttons for the thing in your hand |
| | `screens/buttons.js` | Round buttons, settings |
| | `screens/score.js` | Offer Finish decorating when every item has a place |
| | `room/stray.js` | Which thing still waits for a place. Only the rule, tested without a browser |
| | `room/rating.js` | Final placements, half-star thresholds and the chapter record |
| | `screens/ending.js` | The last page |

Outside `src/`: `index.html` (the page), `public/models/` (finished objects), `blender/` (one Python file per object, `kit.py` the tools, `all.sh` builds, `pack.py` shrinks), `tests/` (fast tests of the rules, `npm test`), `checks/` (robots that play the game, and measurements; `coverage.mjs` counts what all of them use), `.github/workflows/` (what GitHub does for a pull request and for a version tag), `wrangler.jsonc` and `public/_headers` (how it is put online).

## Keep it in order

`node checks/code.mjs` watches these. It is part of `npm run quality quick`.

- **One subject per file, at most 300 lines.** When a file needs a second subject, make a new file.
- **`core/` never needs another folder.**
- **No circles.** When two files need each other, move what they share to a file below both. The top of the game may use everything; a part never uses `game.js`.
- **No loose shared variables.** What several parts must know goes in `play` or `motion` (`core/state.js`). What one part knows stays inside it.
- **Everything that moves has a `tick...`**, called from `frame()` in `game.js`. It returns true while it moves.
- **A new file** gets a first line that says what it is for, and a row in the table above.

## The five boxes (they have no names on screen)

| `boxId` | Stands | Holds (item numbers) |
| --- | --- | --- |
| 0 | middle of the rug | toys, diary, clock, bunny mug (0 to 4, 31) |
| 1 | left, beside the bed | clothes (5 to 8) |
| 2 | right of the first | shoes, socks, lamp (9 to 12, 30) |
| 3 | far right | fan, school bag, pencils, books (13 to 22) |
| 4 | on the bare bed | pillow, bolster, covers, kite, calendar (23 to 29) |

The player may open them in any order. The letter comes out of whichever is opened first.

## Couplings that break silently

- **Items are found by number.** `layouts`, `landings` and the tests use the position in `items` (`world.js`). Add new items at the **end** of that list (today the next is 32), never in the middle. That is the end of `decor()`, whatever the item is, until the lists go by name.
- Piles in `landings` name the item below by the same number.
- Places are numbers too: the order of `surfaces` in `room/places.js` must match `room/zones.js`.
- `checks/verify.mjs` places every item. A new one must be placed there, or the finish never comes.
- `checks/overlap.mjs`, `checks/late.mjs`, `checks/bed.mjs`, `checks/full.mjs`, `checks/drag.mjs`, `checks/items.mjs` and `checks/verify.mjs` hold the box positions, the last three in pixels. `checks/landed.mjs` and `checks/show.mjs` read them from the game; do it like that in new checks.
- Hinges are written twice: in `room/bedroom.js` or `unpacking/cartons.js`, and in the Blender file (`carton.py`, `wardrobe.py`, `desk.py`).
- `look/finish.js` assumes the camera sees from .04 to 25 m (their product must be 1).
- `look/surface.js` contains the position of this room's window (look.md).
- `findSpot()` needs `rest`, `w`, `d` and `turn` to be right before the next item is placed: use `footprint()` and `settle()`.
- `startOver()` in `start.js` must undo every new state.
- The room is built while the files are being read, so `main.js` reads `game.js` only after the objects have arrived. Never import another part of the game in `main.js`.

## Test handles

In the browser: `roomStats()` gives positions, places, sizes, draw calls and more; `roomPoint(x, y, z)` gives a point's place on the screen; `roomParts` holds the parts themselves (boxes, items, surfaces). Use them in checks. Fixed pixel positions break with the next camera change.

Never edit source files while checks run: the page reloads and the check fails for no reason.
