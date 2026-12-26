---
name: kotak-kardus-design-system
description: Use when adding, changing or reviewing anything in the Kotak Kardus game - a new object, furniture, room, box, story, letter, mechanic, sound, screen text, colour, light, shader, shadow, effect or camera - or when something in it looks off-style, blurry, stiff, too bright, overlapping, floating, jerky or slow.
---

# Kotak Kardus design system

A cosy unpacking game in the browser: a child's first room in Yogyakarta, 1995. The feeling is *Camper Van: Make it Home*; every model, pattern and word is our own.

**The room as it is now is the minimum.** The owner approved this level. New work must sit next to the old without anyone seeing which came later. If it can't reach that yet, show it as unfinished; do not lower the bar.

Look at the pictures in `references/pictures/` before you make anything visible. They are the standard; the numbers only protect it.

| Picture | Shows |
| --- | --- |
| `floor-day.jpg` | Every object, the light, how things land with space around them |
| `objects-close.jpg` | How much detail an object needs up close |
| `wardrobe-hanging.jpg` | Cloth that hangs, open storage |
| `room-finished.jpg` | A made bed, things on the walls, lamp on the desk |
| `bed-evening.jpg` | Evening: lamp glow, violet shade |
| `pack-phone.jpg` | A close-up action on a phone: one button, one hint |

## Read the page for your job

| You are going to | Read first |
| --- | --- |
| Model, paint, light, shade, add an effect | [references/look.md](references/look.md) |
| Touch dragging, landing, camera, a mechanic, sound, buttons or words | [references/play.md](references/play.md) |
| Put anything anywhere: box, floor, shelf, wall | [references/space.md](references/space.md) |
| Add anything at all (triangles are nearly full) | [references/speed.md](references/speed.md) |
| Add an item, furniture, box, mechanic, room or chapter | [references/recipes.md](references/recipes.md), step by step |
| Write or change any code: which folder and file it belongs in, and the rules that keep it in order | [references/map.md](references/map.md), always |

When these pages and PLAN.md or GUIDE.md disagree, these pages win. When these pages and the code disagree, the code is right: correct the page in the same change.

## Ten rules

1. **Nothing passes through anything.** Not in a box, not when it tumbles out, not when placed, not while a flap or drawer moves.
2. **Nothing floats and nothing sinks.** Every object stands on its base, with a contact shadow.
3. **Soft, rounded, slightly uneven.** No razor edges, no perfect boxes, no flat single colours. Cloth folds and sags.
4. **One light, one surface shader, one toolkit.** Objects come from `blender/kit.py` and use the shared surface in `look/surface.js`. No second material system, no outside models or textures.
5. **What you hold stays under the pointer, in the same frame.** Only its depth, lean and turn are eased.
6. **The camera is steady.** It makes one smooth move, holds completely still, and goes back by itself.
7. **Every action answers** with movement, sound and, on landing, dust or a squash. Nothing pops in or out.
8. **No timer, no fail, no wrong place.** Stars are a bonus. Say why something does not fit ("Too tall for the drawer").
9. **Everything works by finger on a phone held sideways, by mouse, and by keyboard**, and with reduced motion.
10. **Smooth beats pretty.** 60 FPS and the budgets come before any effect.

## What the owner has already rejected

Each of these cost a round of rework. Check your work against the list.

| They saw | The rule it left |
| --- | --- |
| A pair of shoes that was the same shoe twice; sandals with "a weird shape, not actual" | Study the real object first. A pair is a mirrored left and right |
| Clothes like cardboard | Cloth has thickness, folds, a hem, and hangs from its shoulders |
| Cardboard flaps that did not look joined to the box | Parts that meet in reality share an edge in the model |
| A shadow cut off beside the bed | Shadow frames cover the whole room |
| Things and flaps overlapping | Rule 1, measured with `checks/overlap.mjs` and `checks/landed.mjs` |
| A close-up camera that kept drifting | Rule 6 |
| Indonesian and English mixed | All text in the game is English. Names of places stay |
| Letter lines that ignored the paper's ruled lines | Text sits on the grid of what it is written on |
| Names printed on the boxes | Let players discover; no labels |
| Pillows, decorations and a lamp already in place | A room starts bare. The player makes it a home |

## Finished means

Branches, tests first, pull requests and versions: `CONTRIBUTING.md` at the top of the project.

1. `npm run quality` ends with `ALL OK`. It takes about 6 minutes. While you work, use `npm run quality quick` (half a minute) or `npm run quality play` (2 minutes).
2. You looked at `node checks/show.mjs "<name>"` for each new thing: one sheet with its box, the floor, the hand, the desk, the evening and a phone. You compared it with `references/pictures/`, and it goes to the owner too.
3. A budget line that says `FULL` was dealt with (speed.md, "Making room"), not passed on.
4. The owner saw a picture, in plain words, with anything unproven said openly: sounds nobody has heard, real phones, Safari.
5. NOTES.md is up to date, and so are these pages when a rule or a number changed. `pictures/floor-day.jpg` shows every object, so renew it when one is added and approved.

| Thought | Answer |
| --- | --- |
| "They want it tonight, I'll skip the phone checks" | Show less, finished. One good object beats a half-finished room |
| "It is just under the limit" | At 95% or more, make room first. The next person has none left |
| "The check fails because the computer is busy" | It gets a second try alone. If that fails too, it is real |
| "I'll change the number in the check" | Limits change only when the owner approves the result, and you say so |
| "It looks fine in the Blender portrait" | Judge it in the game, in both lights, beside its neighbours |

## Working with the owner

The owner is a designer, new to game development. Use everyday words and explain a term the first time. Make the technical decisions yourself. Ask only about look, feel, story and money. Ask for a photo of the real thing when it comes from their memory. If they say stop, stop at once.
