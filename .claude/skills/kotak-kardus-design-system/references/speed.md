# Speed: the budgets

The owner's first brief: high, stable frame rate on average laptops is critical. Never trade it for looks.

| Budget | Limit | Now (26 December 2026) |
| --- | --- | --- |
| First download | 10 MB | 9.9 |
| Draw calls, one picture | 100 | 98 |
| Triangles, one picture, shadows included | 200,000 | 194,000 |
| Frame time at 1920 x 1080 | steady 16.7 ms, also with the processor 4 times slower | yes |
| Prepared by the graphics card after loading | nothing | nothing |

OpenGame warns below 45 FPS at 1080p, above 50 MiB before the first picture, above 10 s to playable and above 1.2 GiB of memory. Our own limits are stricter on purpose.

**All three are nearly full. Make room before you add the next item.** An item costs about 2 draw calls (itself and its contact shadow), its triangles again for each shadow map while it moves, and 100 to 350 KB.

## Making room, best first

1. Draw all contact shadows in one go. `shade()` makes one mesh per item, about 30 draw calls. One `InstancedMesh` with a colour or attribute for strength gives most of them back.
2. Lighten `hanging.glb` (1.4 MB, 34,000 triangles) with `tris=` in `blender/hanging.py`. Compare the folds before and after.
3. Load what is not on the first screen later: hanging garments, the covered pillow and bolster.
4. Curtains (11,900 triangles) and the wardrobe's hidden back and inside.
5. Another room is a separate load and never on screen together with this one. Same limits per room; at most 5 MB for each later room.

Not options: smaller pictures below the sharpness limits, removing baked corner shade, removing shadows, a lower frame rate.

## Rules

- One mesh per rigid part, joined with `batch()`. One picture per object file.
- Nothing is created while you play: every form exists at startup, hidden, and `rehearse()` draws it once behind the loading screen. `checks/late.mjs` finds what was missed.
- Nothing is redrawn while the room is still. Anything new that moves must report it (the `lively` and `busy` lines in `loop`), and stop reporting when it rests.
- No allocation per frame in loops over items: reuse the vectors at the top of `main.js`.
- Shadow maps update only after a change.
- Slow devices step down by themselves in `quality.js`: corner shadow, then resolution. New effects need a place in that list, or must be free.
- Transparent things that fill the screen are the most expensive thing on a phone.

## Measuring

`npm run quality` starts the game when needed and runs everything, about 6 minutes. Its parts can run on their own: `quick` (half a minute), `play` (2 minutes) and `speed` (4 minutes, with nothing else running on the computer). The first of its three runs has no frame limit and shows how much time a picture really takes: about 4 ms on the owner's M4.

Say what was not measured: a real phone, Safari, a weak laptop. The owner's computer is much faster than most.
