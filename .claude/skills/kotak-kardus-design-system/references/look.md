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

Each object: one main colour, one or two companions, one small accent. The room itself is mostly soft green, coral and cream; the brightest colours belong to things you can hold. A thing that is green in real life may be green: make it clearly darker or stronger than the walls.

## Shape

- Work in metres, Y up, +Z toward the player, base at y = 0, centred on x and z.
- **Small things are bigger than life, large things are true.** Otherwise a cup disappears in the room, above all on a phone:

  | Real width | Drawn | Examples (width x height, cm) |
  | --- | --- | --- |
  | under 15 cm | 1.5 to 2 times | clock 22 x 32, pencil cup 12 x 26, duck 21 x 27, bunny mug 22 x 14 |
  | 15 to 30 cm | about 1.5 times | diary 22 x 31, toy bus 31 x 22, a pair of shoes 25 x 30 |
  | over 30 cm | as in life | school bag 36 x 38, fan 39 x 47, lamp 28 x 45 |

  Nothing you can hold is under 12 cm in its largest direction. Put it on the floor beside the duck and the bus and judge the size there, on a phone picture too. Model it in its real size and let `finish(..., grow=1.6)` enlarge it, so the proportions stay true.
- Study two or three photos first. Decide what makes the silhouette recognisable at 60 pixels high, and exaggerate that a little.
- Every edge is rounded: `block(..., r=)` at least 2 mm on small things, 5 to 12 mm on furniture.
- Show how it is made: seams, stitches, feet, hinges, handles, thickness at every open edge.
- Break perfection: a slight lean, `wobble`, `wrinkle`, uneven spacing. Never two identical copies next to each other.
- Pairs are mirrored, with one turned a little.
- Cloth: `sheet` or `slab` with thickness, folds that start where it is held, a hem or border.
- Moving parts are separate pieces with their pivot on the hinge (`piece(name, pivot)`).

## Toolkit (`blender/kit.py`)

New objects are made here. (The kite, the calendar and the letter are flat paper and still drawn in code with `look/shapes.js` and `look/art.js`; that is fine for paper only.)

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
| Not quite round, with a dent | `lathe(..., wobble=fn(r, y, angle))` |
| Leave out faces nobody can see (the skin inside a cup) | `hide=fn(centre, normal)` on any shape. It saves triangles and gives the rest more picture |
| One object | `finish(name, size, tris=, pivot=, grow=)`. With a handle or spout on one side, `pivot` puts the middle of the whole thing at the middle of its footprint |
| Several that share a picture | `piece(...)` for each, then `finish_pieces(name, size)`. `together=True` when they never part, `'below'` when one is put over another later |

Paint kinds: `plain wood cloth print glaze enamel metal plush leather paper card check rib floral picture`. `enamel` runs a `second` colour through the first. `crease=.4` keeps the painted corner shade light, for the inside of a white cup. Each kind also sets how the surface takes light:

| Finish | Value | Looks like |
| --- | --- | --- |
| glaze, enamel 1, metal .85 | above 0 is polish | mirrors the window softly |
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
| Folded garment / hanging garment | 5,000 to 8,000 / 5,500 to 7,600 | 768 | 840+ / 310+ |
| Furniture | 4,000 to 9,000 | 1024, only bed and wardrobe 2048 | 200+ |

`node checks/audit.mjs list` prints these numbers for every object and fails outside the limits. The weakest today are the wardrobe (201) and the bedding (209): improve them, don't copy them. Put printed detail that must stay sharp (woven cane, calendar) in a repeating or drawn picture (`look/art.js`).

## Surface shader (`look/surface.js`)

All objects share `surface()`: a Lambert material plus, in this order, daylight bouncing in from the window, warm rim light, fuzz for fibre, glow through thin cloth, a blurred window reflection for polish, the lamp's pool of light, and the highlight for hover or "does not fit". It costs one program for the whole room. Extend that shader when a surface needs something new; add a new value to `_finish` or a uniform. Never a separate `MeshStandardMaterial`, environment map or extra light.

These constants describe **this** room's window. Another room needs its own (recipes.md): reflection centre `(-.46, 1.77)` and half size `(1.02, .78)`, bounce centre `(-.52, 1.75, .2)`, daylight direction `(-.285, .613, -.736)`.

Tone: `LOOK` in `look/finish.js`: exposure 1.1, highlights roll off to cream from .78, saturation .95, corner shadow strength 1 reaching .34 m. Shadows lift to a rosy dark, whites are warm paper. `checks/look.mjs` measures the result in six views and fails when light, contrast, colour or warmth drift, or whites burn out. Change its saved numbers only after the owner approved the new look.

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
