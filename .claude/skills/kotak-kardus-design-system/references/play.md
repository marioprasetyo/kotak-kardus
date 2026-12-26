# Play: hands, camera, mechanics, sound, screen

Motion uses two springs from `feel.js`: `glide` (arrives without overshoot) and `sway` (goes a little past and settles). Both are exact at any frame rate. Do not add `x += (goal - x) * 0.1` style easing: it changes with the frame rate.

## In the hand

| | Value |
| --- | --- |
| Follows the pointer | same frame, at the point you grabbed |
| Depth, nudges aside | `glide` 17 and 21 |
| Floats above where it will land | 7 cm; pictures 7 cm in front of the wall |
| By finger | 58 px above the fingertip |
| Lean while moving | `sway` 13, at most .3 rad, heavier things slower |
| Turning | 45 degree steps: wheel, E / Q, right-click, Turn button, second-finger tap |
| Landing mark | the contact shadow glides to the exact place |
| Tap to pick up, tap to place | works everywhere dragging works |

Finger tolerance: a press moves after 9 px (mouse 5), and a tap also finds things 11 and 21 px beside it.

## Letting go

- Straight above its place it falls, .09 to .24 s. Otherwise it flies in a low arc, .19 to .46 s.
- With no place under it, it goes back where it was, and says why when there was a reason.
- It can be caught in the air.
- Soft (`plush`): squash up to 20%. Hard: a third of that, plus a small rock.

## Camera

| | Value |
| --- | --- |
| Views | six in `views`, 43 to 50 degree lens; C steps through, R goes home |
| Closer while carrying to storage | starts after .26 s over it (.9 s if you started there), one move of .85 s, then **zero** movement until the drop, back .75 s after it landed |
| Looking around | drag the room by mouse, two fingers on touch; at most .57 rad sideways |
| Zoom | lens 21 to 62 degrees |
| Squarer screens | see more from top to bottom, so nothing at the sides is lost |

The point under the pointer stays under it during the move. New storage furniture gets an entry in `PLACES`: the corners that must stay in view.

## Mechanics in the game

Reuse these before inventing one. Each works by drag, tap, keyboard or button, and by finger.

| Mechanic | How it behaves | Code |
| --- | --- | --- |
| Open a box | Tap to come close, swipe the tape (starting anywhere) or press Cut tape. Long flaps open, then short, the letter rises, things pour onto the floor one by one | `packing.js`, `unbox.js` |
| Place freely | Slides around neighbours to the nearest free spot | `landAt`, `place.js` |
| Stack | Book on book, cloth on cloth; point anywhere at the pile. The lowest one carries the pile | `pileAt`, `carries` |
| Stand or lie | Books stand on shelves and lie elsewhere; Turn switches | `books.js` |
| Hang on the rail | Garments unfold in .18 s, 21 cm apart | `fitStorage`, `form` |
| Hang on a wall | Kite and calendar, any free wall, side by side | `wallAt`, `hangAt` |
| Doors, drawers, basket | Tap to open and close. While you carry, they open by themselves after .13 s and close 1.3 s after the drop. What the player opened stays open | `openers`, `needs` |
| Tear a vacuum pack | Tap a flat pack, swipe the red strip or press Tear open, it bursts and swells | `bedding.js`, `inspectPack` |
| Put a cover on | Drop it on its pillow, bolster or bed. Things on the bed hop up while the cover slides under | `dressAt`, `putOn` |
| Lamp | Tap it for evening; its light goes where it stands | `tickLamp` |
| Finish | All placed: one memory line and a photo. Keep decorating, or repack everything | `showMemory` |

A new mechanic must: copy a real action, be findable without reading, show a hint of at most seven words, have a button for people who cannot swipe, never lose an item, reset with "Repack all boxes", and get its own check in `checks/`.

Small surprises make objects worth touching (the fan turns, the duck squeaks, the clock rings once). Give one to roughly every fifth item. A tap always picks the thing up first; its surprise comes as it lands or while it stands.

## Sound

Everything is made in code; no audio files. All of it goes through one limiter. Object sounds sit clearly above the music.

- Every pick-up, landing, drawer and tear has a sound of .08 to .75 s. Soft surfaces are lower and duller, small things higher.
- `sound(soft, weight, pickup)` for touch, `hiss(...)` for plastic, air and cloth, `voice(t)` for a thing's own small sound (very quiet).
- Sound starts with the first press, stops when the tab is hidden, and has its own switch, separate from music.
- `checks/music.mjs` measures level. A meter is not an ear: always say when nobody has listened.

## Screen

The screen shows the room. Everything else is paper at the edges.

| | Value |
| --- | --- |
| Text | Nunito 800; titles Fraunces 600; the letter Kalam |
| Ink / paper | `#573a31` on `#fff9e9`; small labels `#a5573d` |
| Hint | one line, `#fff9e9` on `#4e3229`, bottom centre, gone after about 3.5 s |
| Main action | green `#427d6d` in cards, `#376e60` over the room, cream or white text |
| Card | radius 18 px, border `#77463055`, a 3 px solid lower edge plus a soft shadow |
| Buttons | round, 44 px, line icons 2.1 px with round ends. At least 44 px on touch |
| Star | `#ffc456` with a brown edge |

Every button has a `title` and `aria-label` with its key. At most seven round buttons. Nothing covers an object the player needs. With reduced motion, things arrive at once.

## Words

- English only, short, warm, no exclamation marks except when finished. "Tap a flat pack to tear it open."
- Name the thing, not the system: "Too tall for the drawer", never "Invalid placement".
- The parent is "Mom". Place names and Indonesian objects without an English word keep their name, spelled the same everywhere.
- The help card stays at three short paragraphs plus the key list. A new mechanic adds at most one sentence.
- A letter: a date, "My darling,", three paragraphs of one to three short sentences, one object that matters, one thing to do tonight.
