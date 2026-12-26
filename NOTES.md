# Notes: where we are, and what comes next

Updated 26 December 2026. To continue, in the same session or a new one in this folder, type:

> Read NOTES.md and continue

[PLAN.md](PLAN.md) has the whole plan. This file only has the work in progress.

## What you asked for, in order

1. Shoes and sandals should be a real left and right pair, with a real shoe shape and no hole.
2. Remake the furniture in Blender.
3. Make drag and drop feel like *Camper Van: Make it Home*.

## State

| Work | State |
| --- | --- |
| Sneakers and sandals: new shape, left and right, hole closed | Done, and checked in the game |
| Bed, blanket, pillow, bolster | In the game |
| Wardrobe, two doors, drawer, basket | In the game |
| Cardboard box with four moving flaps | In the game, with a paper label on each box |
| Drag and drop | **In progress.** Design below. New files: `place.js` (where things fit) and `feel.js` (how they move), used by `main.js` |
| Tests, speed, download size | Not run since these changes |

## Next steps

1. **Drag and drop** (below).
2. **Test:** `npm test`, the finger check, speed, download size.
3. **Save:** before and after pictures in `previews/`, update `PLAN.md`, commit on the branch `look-test`.

## Drag and drop: the design

**Fault found:** the rug and the floor are two separate surfaces, so an item touching both fits on neither. That is why the duck said "Find a clear surface" with plenty of room.

- The rug and floor become one ground.
- A held item stays exactly under the pointer. Only its distance glides, so it slides smoothly from floor to desk.
- It swings a little as you move it, like something held from the top.
- Near another item it slides around it to the closest free spot, instead of refusing.
- Flat things can carry other things: the diary and folded clothes. Moving the lower one takes the upper ones along.
- What you see is where it lands. If it cannot fit, it turns soft red *before* you let go, then goes back to its old place.
- Landing: a short fall, a soft squash for cloth and toys or a small rock for hard things, a little dust and a sound.
- Pointing at an item makes it glow softly and grow a little.
- One turn is one clear step (45 degrees). The mouse wheel turns the item in your hand.
- Doors and the drawer open by themselves when you carry something to them.
- Things that are too tall for a shelf are refused. Today the fan goes through it.
- With "reduce motion" on, no swing, squash or dust.

## For the builder

- Numbers the furniture must keep, because placing depends on them: the `surfaces` and `obstacles` tables in `main.js`. Hinges: left door `(.81, 0, .713)`, right door `(2.561, 0, .713)`, drawer `(1.68, .405, .696)`. Box flaps: sides `(±.36, .355, 0)`, lids `(0, .366, ±.271)`.
- Model names: `bed`, `blanket`, `wardrobe`, `doorLeft`, `doorRight`, `drawer`, `cartonBody`, `cartonSideLeft`, `cartonSideRight`, `cartonLidBack`, `cartonLidFront`.
- Build in Blender: `KK_THREADS=5 sh blender/all.sh bed wardrobe`. Two at a time, about a minute each.
- `verify.mjs` clicks fixed positions at 1366×768. If a landing rule changes, use positions from `roomStats()`.
- Budgets: 10 MB download, 100 draw calls, 200,000 triangles, 60 FPS. Before the furniture: 6.4 MB, 68 and 170,000. The new furniture is heavier than the old, so measure it.
- Finger check: `node checks/touch.mjs`. Close pictures of everything: `node checks/items.mjs label`. Both need the game running at http://127.0.0.1:5173 and save pictures in `/tmp` (or `OUT=folder`).
- Never tested: a real phone or tablet, Safari, a weak laptop.
