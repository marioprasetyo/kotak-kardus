# Space: nothing overlaps, nothing floats

Everything is in metres. Two checks measure this page: `checks/overlap.mjs` (inside and around the boxes, while they open) and `checks/landed.mjs` (after everything has tumbled out). Both are part of `npm run quality quick`.

## Footprint

Each item is a turned rectangle for the placement code: `size: [half width, half depth, grip height, weight]`.

- Measure the finished model, handles, ears and leaves included, and add 1 to 3 mm. Too small makes things cut into each other; too big leaves strange gaps.
- Grip height is where the hand holds it, about the middle.
- Weight runs from 28 (heavy: fan, clock) to 46 (light: duck). It sets the sound and how slowly it swings.
- `tall` is measured from the model by itself. `top` is how high another thing can lie on it; 0 means nothing can.
- An item with two shapes (flat and hung) uses the flat one; on walls `face: [half width, up, down]` from the nail.

## Heights

| Surface | y |
| --- | --- |
| Floor / rug | .002 / .014 |
| Contact shadow above its surface | .009 |
| Bare mattress / covered bed at the head / covered bed | .572 / .586 / .606 |
| Desk / stool / wardrobe floor | .795 / .51 / .564 |
| Drawers | .372, .179; desk drawers .6455 |
| Side shelves / bookcase boards | .977, 1.43, 1.874 / 1.245, 1.561 |
| Rail | 1.947 |

Two flat things closer than 2 mm flicker. Keep that much between them.

## In a box

`layouts` in `unpacking/packing.js`: `[x, z, width, depth, tilt, turn, lift]` in box space. Inside there is .66 by .485 m, and .284 m of height below the letter.

- An item that is too big is shrunk to fit and grows while it pours out. Below about 70% that becomes visible (the fan, packed at about 60%, is the one exception and no example): use another box, another tilt, or a real packing idea (rolled up, vacuum flat, folded).
- Slots do not share space, not even by a corner. At most 5 mm.
- Boxes 1 (4 things) and 2 (5) have space left. Boxes 0 (6) and 4 (7) are nearly full, and box 3 has the most there may be (10).
- Heavy and flat things at the bottom, light ones on top. A full box looks packed, with small gaps.
- The box itself stands where all four flaps can swing open (about .7 m around it) without touching furniture, walls or other boxes.

## Falling out

`landings`, in the same file: `[x, z, turn]`, or `[dx, dz, turn, index of the item it lands on]` for a pile.

- At least 2 cm between any two things, including things from other boxes, and outside `obstacles`.
- Free, visible and easy to press **whichever box is opened first**. A place that is fine with every box open can lie behind a box that is still closed. `landed.mjs` opens each box alone as well.
- Whole on the rug or whole beside it, never over its edge. Not under a button. Tall things to the back, small ones to the front.
- A thing that will grow (vacuum pack) keeps its full size free around it.
- Turn each a little, up to about .35 rad, so it looks tumbled and not sorted.

## On furniture

- A surface is one entry in `surfaces` (`room/places.js`), with its number in `room/zones.js`: name, height, `x0 x1 z0 z1`, resting `angle` (tidy .13, playful up to .8, bedding and drawers 0), `soft`.
- Fixed things that reach into a surface go in `obstacles`, with a height when low things may pass underneath.
- Closed spaces get a `ceilings` height: the next shelf, or where the drawer still closes.
- Anything that opens must clear the floor items, the stool and the open drawers beside it. Test it with a full floor.
- Player placement is solved by `findSpot`, `fitStorage`, `hangAt`. Extend their data; do not write a second placement routine.
- Refuse with words. If there is truly no space: "No room here".
