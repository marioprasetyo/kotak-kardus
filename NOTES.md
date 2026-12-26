# Notes: where we are, and what comes next

Updated 26 December 2026. To continue, in the same session or a new one in this folder, type:

> Read NOTES.md and continue

[PLAN.md](PLAN.md) has the whole plan. This file only has the work in progress.

## Done and saved

- Sneakers and sandals are a real left and right pair.
- The bed, wardrobe and cardboard boxes are remade in Blender and in the game.
- New drag and drop: things follow the pointer, slide around each other, stack (diary and folded clothes), squash when they land, glow under the pointer, and turn red when they do not fit. Doors and the drawer open by themselves when you carry something to them.

## Your feedback, in progress

| You asked | How it will work | State |
| --- | --- | --- |
| The letter should be in one language | All words in the game are English now: letter, box labels, calendar | Done |
| Shirts and books can be stacked | Shirts and the diary already stack. Each schoolbook becomes its own item and stacks too | Shirts done |
| Desk drawers and the wardrobe all open | Two desk drawers and the bottom wardrobe drawer become real drawers | Not started |
| Pull out the basket and put things in it | It moves to the lowest side shelf, slides forward like a drawer, and holds small things | Not started |
| Books one by one in a bookcase | A small bookcase on the wall above the bed. Books stand side by side in it. The kite moves to the right wall | Not started |
| Music | A calm tune of our own, made in code, with an on and off button | Not started |
| Zoom to the wardrobe while dragging, without pressing C | The camera moves closer around your pointer when you carry something there. Once the item is dropped, the camera returns by itself to where it was before. The same for the bookcase | Not started |

Then: test (`npm test`, `node checks/place.mjs`, `node checks/drag.mjs`, `node checks/touch.mjs`, `node checks/full.mjs`), pictures in `previews/`, update `PLAN.md`, commit on `look-test`.

## For the builder

- Numbers the furniture must keep, because placing depends on them: the `surfaces` and `obstacles` tables in `main.js`. Hinges: left door `(.81, 0, .713)`, right door `(2.561, 0, .713)`, drawer `(1.68, .405, .696)`. Box flaps: sides `(±.36, .355, 0)`, lids `(0, .366, ±.271)`.
- Model names: `bed`, `blanket`, `wardrobe`, `doorLeft`, `doorRight`, `drawer`, `cartonBody`, `cartonSideLeft`, `cartonSideRight`, `cartonLidBack`, `cartonLidFront`.
- Build in Blender: `KK_THREADS=5 sh blender/all.sh bed wardrobe`. Two at a time, about a minute each.
- `verify.mjs` clicks fixed positions at 1366×768. If a landing rule changes, use positions from `roomStats()`.
- Budgets: 10 MB download, 100 draw calls, 200,000 triangles, 60 FPS. With the new furniture and everything unpacked: 8.5 MB, 64 and 178,000.
- Finger check: `node checks/touch.mjs`. Close pictures of everything: `node checks/items.mjs label`. Both need the game running at http://127.0.0.1:5173 and save pictures in `/tmp` (or `OUT=folder`).
- Never tested: a real phone or tablet, Safari, a weak laptop.
