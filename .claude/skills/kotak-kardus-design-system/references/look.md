# Look: shape, paint, light, shadow, effects

## Style in one paragraph

A picture-book room at real size. Shapes are chunky and rounded, proportions a little fuller than life, details few but true (a buckle, a hem, a label). Surfaces look brushed by hand. Light is warm and creamy, shadows are soft and rosy, never grey or black. No outlines.

## Colour

Start from these. A new colour must sit between them, at the same softness.

| Role | Colours |
| --- | --- |
| Wood | oak `d49665` `d9995f`, honey `eeb37c`, pale `f5c490`, dark `865037` |
| Cream and paper | `fff1d6` `fff3dc` `fff0d6` `fbeccb` |
| Painted furniture | frame `ffe3bd`, trim `ffecc6` |
| Coral and red | coral `d9775f`, toy red `dc4c40` `d9574a`, bag `c23a30`, peach `f3b9a4` `ffb09c` |
| Green | wall `aac7af`, rail `73a48b`, window `72b998`, mint `86c0a8`, sage `9fb488` |
| Blue | teal `63b0b3`, cloth `526fa0`, sky `bdd3e4`, shoe `5f93c4` |
| Yellow and brass | butter `f6d592`, mustard `e8ae52`, gold `e2a34a`, brass `df9c48` |
| Dark details | ink `4a3032` `43292d`, rubber `47343a`. Never pure black |
| White | at most `fff3dc`-like. Large white things need `e9e0d0`, or they burn out in the sun |

Each object: one main colour, one or two companions, one small accent. Green and coral belong to the room; the brightest colours belong to things you can hold.

## Shape

- Work in metres, Y up, +Z toward the player, base at y = 0, centred on x and z. Use the real object's size (a clock is 21 cm wide, a shoe pair 26 cm).
- Study two or three photos first. Decide what makes the silhouette recognisable at 60 pixels high, and exaggerate that a little.
- Every edge is rounded: `block(..., r=)` at least 2 mm on small things, 5 to 12 mm on furniture.
- Show how it is made: seams, stitches, feet, hinges, handles, thickness at every open edge.
- Break perfection: a slight lean, `wobble`, `wrinkle`, uneven spacing. Never two identical copies next to each other.
- Pairs are mirrored, with one turned a little.
- Cloth: `sheet` or `slab` with thickness, folds that start where it is held, a hem or border.
- Moving parts are separate pieces with their pivot on the hinge (`piece(name, pivot)`).

## Toolkit (`blender/kit.py`)

New objects are made here. (The kite, the calendar and the letter are flat paper and still drawn in code with `mesh.js` and `art.js`; that is fine for paper only.)

One file per object, `blender/<name>.py`, with a function of the same name. `clock.py` is a good small example, `carton.py` for moving parts, `bedding.py` for soft things.

| Need | Use |
| --- | --- |
| Turned or round things | `lathe(profile, paint, place)` |
| Boards, boxes | `block(w, h, d, paint, place, r=)` |
| Pebbles, noses, feet | `blob`, `power` |
| Bags, cushions, sleeves | `bag`, `slab`, then `fuse` to melt parts into one soft body |
| Wires, handles, piping | `tube(curve(points), r, paint)`, `loop` |
| Cloth, paper | `sheet(cols, rows, fn, paint, thick=)` |
| Place something | `at(x, y, z, rx, ry, rz)`, `between(a, b)` |
| One object | `finish(name, size, tris=)` |
| Several that share a picture | `piece(...)` for each, then `finish_pieces(name, size)`. `together=True` when they never part, `'below'` when one is put over another later |

Paint kinds: `plain wood cloth print glaze metal plush leather paper card check rib floral picture`. Each kind also sets how the surface takes light:

| Finish | Value | Looks like |
| --- | --- | --- |
| glaze 1, metal .85 | above 0 is polish | mirrors the window softly |
| leather .5, wood .42, plain .30 | | a dull shine at low angles |
| paper, card 0 | | matt |
| cloth, print, check, rib, floral -.55 | below 0 is fibre | soft light on the edges |
| plush -.8 | | furry edge |
| -1 | | thin cloth, daylight glows through |

Build and look: `KK_THREADS=5 KK_PORTRAIT=<folder> sh blender/all.sh <name>`. It takes half a minute to a minute, saves `<folder>/<name>.png`, and packs the file.

## Detail

| | Triangles | Picture | Sharpness |
| --- | --- | --- | --- |
| Small thing (cup, clock, duck) | 3,000 to 4,500 | 512 | 580+ dots a metre |
| Hero thing you look at closely (Bunny, bus, bag) | up to 9,000 | 512 to 1024 | 580+ |
| Book | 300 to 1,900 | shared 1024 | 480+ |
| Folded garment / hanging garment | 5,000 to 8,000 / 7,000 to 10,000 | 768 | 840+ / 310+ |
| Furniture | 4,000 to 9,000 | 1024, only bed and wardrobe 2048 | 200+ |

`node checks/audit.mjs list` prints these numbers for every object and fails outside the limits. The weakest today are the wardrobe (201) and the bedding (209): improve them, don't copy them. Put printed detail that must stay sharp (woven cane, calendar) in a repeating or drawn picture (`art.js`).

## Surface shader (`mesh.js`)

All objects share `surface()`: a Lambert material plus, in this order, daylight bouncing in from the window, warm rim light, fuzz for fibre, glow through thin cloth, a blurred window reflection for polish, the lamp's pool of light, and the highlight for hover or "does not fit". It costs one program for the whole room. Extend that shader when a surface needs something new; add a new value to `_finish` or a uniform. Never a separate `MeshStandardMaterial`, environment map or extra light.

These constants describe **this** room's window. Another room needs its own (recipes.md): reflection centre `(-.46, 1.77)` and half size `(1.02, .78)`, bounce centre `(-.52, 1.75, .2)`, daylight direction `(-.285, .613, -.736)`.

Tone: `look.js` `LOOK`: exposure 1.1, highlights roll off to cream from .78, saturation .95, corner shadow strength 1 reaching .34 m. Shadows lift to a rosy dark, whites are warm paper. `checks/look.mjs` measures the result in six views and fails when light, contrast, colour or warmth drift, or whites burn out. Change its saved numbers only after the owner approved the new look.

## Light and shadow

| | Morning | Evening |
| --- | --- | --- |
| Sun, through the window | `ffeccd` 4.6 from (-1.87, 5.45, -5) | `9fa4ff` .95, moonlight |
| Fill, from above and front | `fff4ec` 1.3 | `a9a0ea` .42 |
| Sky and ground | `fffbf7` / `ecd0ca` 1.36 | `8e8cd0` / `7a5a78` .62 |
| Lamp | off | warm pool in the shader, follows the lamp, 1.55 fall-off, no shadow |

One number, `mood.dusk`, blends everything in 1.3 seconds. New surfaces and views must read it, so evening works everywhere.

Four layers of shade, all needed:
1. **Painted** corner shade, baked into every object's picture by `finish`.
2. **Sun and fill shadows**: 2048 (1024 on touch) and 1024, soft edges, `fitShadow` frames the whole room. An invisible board (`eaves`) keeps sun from leaking over the back wall.
3. **Contact blob** under everything that stands (`shade`), .51 strong at rest and .36 while it marks the landing place.
4. **Corner shadow** over the whole picture, dropped first on slow devices.

Shadow maps are redrawn only when something moved: set `r.shadowMap.needsUpdate = true`. Things in your hand, tumbling or still growing cast no shadow, because an outdated one ripples over them. Do not touch `bias`, `normalBias` or `radius` without checking stripes on walls and gaps under feet in both lights.

## Effects

| Moment | Effect | Length |
| --- | --- | --- |
| Landing | 7 to 12 cream dust bits, half as strong on soft surfaces | .34 to .54 s |
| Landing | soft things squash and wobble, hard things rock a little; neighbours within 42 cm feel it | under .5 s |
| Hover | grows 3.5% and glows warm | springy |
| Does not fit | soft red over the object, with the reason in words | until you move on |
| Favourite place | one star rises | 1 s |
| Vacuum pack bursts | plastic opens and fades, strip curls away, pillow swells a little too far and settles | .75 s, 1.35 s |

Effects are small, cream or warm, short, and caused by something the player did. No glitter, screen shake, bloom, or anything that hides the object. One drawing for all bits of an effect. Anything transparent uses `forceSinglePass: true` when double-sided. Whatever starts hidden is drawn once behind the loading screen (`rehearse`), or the first use freezes the picture.
