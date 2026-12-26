# Speed: the budgets

The owner's first brief: high, stable frame rate on average laptops is critical. Never trade it for looks.

| Budget | Limit | Now (26 December 2026) |
| --- | --- | --- |
| First download | 10 MB | 9.7 |
| Draw calls, a picture where nothing changes | 100 | 98 |
| Triangles, a picture where nothing changes | 200,000 | 194,900 |
| Draw calls, a picture that also redraws the shadows | 230, may only go down | 224 |
| Triangles, a picture that also redraws the shadows | 600,000, may only go down | 584,600 |
| Frame time at 1920 x 1080 | steady 16.7 ms, also with the processor 4 times slower | yes |
| Prepared by the graphics card after loading | nothing | nothing |

Shadows are redrawn when a door moves, a box opens or something lands. Then everything is drawn three times: once for you and once for each of the two shadow maps. It holds 60 FPS on the owner's M4, but it is the first thing that could stutter on a weak laptop.

OpenGame warns below 45 FPS at 1080p, above 50 MiB before the first picture, above 10 s to playable and above 1.2 GiB of memory. Our own limits are stricter on purpose.

**They are nearly full. Make room before you add the next item.** An item costs about 2 draw calls (itself and its contact shadow), its triangles again for each shadow map while it moves, and 100 to 350 KB.

## Making room, best first

The gains are estimates until somebody measures them.

An item needs some of all three: a draw call or two, its triangles, and its file. Pick the row for the budget that is full.

**Rows 1 and 6, and lighter curtains, are already made** on the git branch `trial-item`, together with an enamel mug that was made to test this design system. Its complete check was OK: 60 draw calls instead of 98, 8.9 MB instead of 9.67, 5,300 triangles fewer, with the mug counted. None of it is in the game. Bring it over when the owner has said yes; the mug and the curtains (slightly paler folds) are a question of look, so ask about those two apart.

| Do | Helps |
| --- | --- |
| 1. Draw all contact shadows in one go: one `InstancedMesh` with a strength per item, behind the same `t.shadow` interface. `shade()` makes one mesh per item today | about 30 draw calls |
| 2. Leave small and hidden things out of the fill light's shadow map, or give both maps simple stand-in shapes. The fill shadow is very soft, so this may be invisible. Not tried yet | the heavy pictures, up to a third |
| 3. Do not draw what is behind closed wardrobe doors and in closed drawers | triangles and draw calls once things are put away |
| 4. Lighter curtains (11,900 triangles) and the wardrobe's back and inside | triangles, download |
| 5. Load what the first screen does not show a moment later: hanging garments, the covered pillow and bolster | first download |
| 6. Smaller files from `blender/pack.py`: the finish value fits in the unused fourth byte beside each direction | first download, about .8 MB |
| 7. Another room is a separate load, never on screen together with this one. Same limits per room, at most 5 MB for each later room | everything |

Compare before and after in the game, close up, side by side. The hanging clothes went from 34,400 to 26,600 triangles this way, and the pictures side by side look the same.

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

`npm run quality` starts the game when needed and runs everything, about 6 minutes. Its parts can run on their own: `quick` (half a minute), `play` (2 minutes) and `speed` (3 minutes, with nothing else running on the computer). The first of its two runs has no frame limit and shows how much time a picture really takes: about 4 ms on the owner's M4.

Say what was not measured: a real phone, Safari, a weak laptop. The owner's computer is much faster than most.
