# Map: what lives where

| File | Holds |
| --- | --- |
| `main.js` | Loop, camera, dragging, placement, storage, sound, screens. Tables: `views PLACES surfaces obstacles ceilings openers favorites extents homes` |
| `mesh.js` | Shared surface shader, `model()`, simple shapes, `shade()`, `batch()`, evening and lamp values |
| `look.js` | Whole-picture finish: corner shadow, tone, grade |
| `room.js` | Walls, floor, window, furniture, books, fan |
| `toys.js packing.js bedding.js decor.js books.js` | The items; `packing.js` also the boxes |
| `unbox.js` | Slots in the boxes, pouring, landing places |
| `place.js` | Free-spot search. Only numbers, tested without a browser |
| `feel.js` | Springs and dust |
| `art.js` | Patterns drawn in code. Uses a fixed dice: new art gets its own `generator(seed)`, or the room changes |
| `music.js` | The tune, as notes |
| `quality.js` | Steps down on slow devices |
| `models.js` | List of object files, loading |
| `blender/` | One Python file per object, `kit.py` the tools, `all.sh` builds, `pack.py` shrinks |
| `checks/`, `verify.mjs` | The tests |

## The five boxes (they have no names on screen)

| `boxId` | Stands | Holds (item numbers) |
| --- | --- | --- |
| 0 | middle of the rug | toys, diary, clock, enamel mug (0 to 4, 31) |
| 1 | left, beside the bed | clothes (5 to 8) |
| 2 | right of the first | shoes, socks, lamp (9 to 12, 30) |
| 3 | far right | fan, school bag, pencils, books (13 to 22) |
| 4 | on the bare bed | pillow, bolster, covers, kite, calendar (23 to 29) |

The player may open them in any order. The letter comes out of whichever is opened first.

## Couplings that break silently

- **Items are found by number.** `layouts`, `landings`, `favorites`, `extents`, `voice` and the tests use the position in `items`. Add new items at the **end** of that list (today the next is 32), never in the middle.
- Piles in `landings` name the item below by the same number.
- `matched()` decides stars per `kind`. A new kind also needs `select()` (buttons), `homes` (one-press placing) and the F key list in `onkeydown`.
- `verify.mjs` places every item. A new one must be placed there, or the finish never comes.
- `checks/overlap.mjs`, `late.mjs`, `bed.mjs`, `full.mjs`, `drag.mjs`, `items.mjs` and `verify.mjs` hold the box positions, the last three in pixels. `landed.mjs` and `show.mjs` read them from the game; do it like that in new checks.
- Hinges are written twice: in `room.js` or `packing.js` and in the Blender file (`carton.py`, `wardrobe.py`, `desk.py`).
- `look.js` assumes the camera sees from .04 to 25 m (their product must be 1).
- `mesh.js` contains the position of this room's window (look.md).
- `findSpot` needs `rest`, `w`, `d` and `turn` to be right before the next item is placed: use `footprint()` and `settle()`.
- `bed.reset()` and the `#again` handler must undo every new state.

## Test handles

`roomStats()` in the browser gives positions, places, sizes, draw calls and more; `roomPoint(x, y, z)` gives a point's place on the screen. Use them in checks. Fixed pixel positions break with the next camera change.

Never edit source files while checks run: the page reloads and the check fails for no reason.
