# Play: hands, camera, mechanics, sound, screen

Motion uses two springs from `core/feel.js`: `glide` (arrives without overshoot) and `sway` (goes a little past and settles). Both are exact at any frame rate. Doors, drawers and the camera use a third one, `ease`, with a share worked out from the time that passed. Do not add `x += (goal - x) * 0.1` style easing: it changes with the frame rate.

## In the hand

| | Value |
| --- | --- |
| Follows the pointer | same frame, at the point you grabbed |
| Depth, nudges aside | `glide` 17 and 21 |
| Floats above where it will land | 7 cm; pictures 7 cm in front of the wall |
| By finger | 58 px above the fingertip |
| Lean while moving | `sway` 13, at most .3 rad sideways and .2 forward, heavier things slower |
| Turning | 45 degree steps: wheel, E / Q, right-click, Turn button |
| Landing mark | the contact shadow glides to the exact place |
| Tap to pick up, tap to place | works everywhere dragging works |

Finger tolerance: a press moves after 9 px (mouse 5), and a tap on empty space also finds things 11 and 21 px beside it. Swipes use the exact starting point. While carrying by tap, door and drawer fronts toggle storage. Tap inside to place. Cancel returns the item. The camera button opens six views on touch. Dragging at a side edge for .28 s scrolls the view unless reduced motion is on.

## Letting go

- Straight above its place it falls, .09 to .24 s. Otherwise it flies in a low arc, .19 to .46 s.
- With no place under it, it goes back where it was, and says why when there was a reason.
- It can be caught in the air.
- Soft (`plush`): squash up to 20%. Hard: a third of that, plus a small rock.

## Camera

| | Value |
| --- | --- |
| Views | six in `views`, 43 to 50 degree lens; C steps through, R goes home |
| Closer while carrying to storage | starts after .26 s over it (.9 s if you started there, .45 s for a book from a row), one move of .85 s, then **zero** movement until the drop, back .75 s after it landed (2.6 s when you moved a book within the bookcase, so you can take the next one) |
| Looking around | drag the room with one finger or mouse, even while carrying by tap on touch. Maximum .57 rad sideways |
| Zoom | lens 21 to 62 degrees, + and − on touch or optional pinch |
| Squarer screens | see more from top to bottom, so nothing at the sides is lost |

The point under the pointer stays under it during the move. New storage furniture gets two things in `camera/closeup.js`: an entry in `PLACES` (the corners that must stay in view) and a line in `furniture()` (the area you point at).

## Mechanics in the game

Reuse these before inventing one. Each works by drag, tap, keyboard or button, and by finger.

| Mechanic | How it behaves | Code |
| --- | --- | --- |
| Open a box | Tap to come close, swipe the tape (starting anywhere) or press Cut tape. Long flaps open, then short, the letter rises, things pour onto the floor one by one | `unpacking/opening.js`, `unpacking/packing.js` |
| Place freely | Slides around neighbours to the nearest free spot | `hand/landing.js`, `hand/place.js` |
| Stack | Book on book, cloth on cloth; point anywhere at the pile. The lowest one carries the pile | `pileAt` in `hand/landing.js`, `items/stacking.js` |
| Stand or lie | Books stand on shelves and lie elsewhere; Turn switches | `items/books.js`, `items/pose.js` |
| Sort a row of books | Hold a book over standing books: they slide aside and it goes between any two. Past the middle of a book it changes places. Let go and they stay, move on and they slide back. Where it was taken from, the row closes. A held book waits in front of the row and is pushed in, so it never passes through another | `hand/row.js` (the rule, only numbers), `hand/parting.js` |
| Hang on the rail | Garments unfold in .18 s, 21 cm apart | `hand/storage.js`, `items/pose.js` |
| Hang on a wall | Kite and calendar, any free wall, side by side | `hand/walls.js` |
| Doors, drawers, basket | Tap to open and close. While you carry, they open by themselves after .13 s. Drawers and the basket close 1.3 s after the drop, doors stay open. What the player opened stays open | `room/openers.js` |
| Tear a vacuum pack | Tap a flat pack, swipe the red strip or press Tear open, it bursts and swells | `unpacking/packs.js`, `items/bedding.js` |
| Put a cover on | Drop it on its pillow, bolster or bed. Things on the bed hop up while the cover slides under | `hand/covers.js` |
| Lamp | Tap it for evening; its light goes where it stands | `look/lights.js` |
| Save and continue | Resume automatically after a reload. Undo or redo up to 40 moves per visit with the arrows or Ctrl/Command Z and Shift Z | `screens/continue.js`, `room/layout.js`, `room/journal.js` |
| Find a loose item | In the help window, only once every box is empty and something is still loose. The camera comes close to one thing: an untouched one, then a closed pack, then a cover that is not on. It hops and glows, the hint names it. Asking again shows the next. Taking it, Esc or a tap beside it goes back to the room. No count, and the player decides where it goes | `camera/find.js`, `room/stray.js` |
| Finish | Once everything is placed, choose Finish decorating. Only then show stars, a photo and an optional hint. Keep decorating or repack. | `room/rating.js`, `screens/score.js`, `screens/ending.js` |

A new mechanic must: copy a real action, be findable without reading, show a hint of at most seven words, have a button for people who cannot swipe, never lose an item, reset with "Repack all boxes", and get its own check in `checks/`.

Small surprises make objects worth touching (the fan turns, the duck squeaks, the clock rings once). Give one to roughly every fifth item. A tap always picks the thing up first; its surprise comes as it lands or while it stands.

## Sound

Everything is made in code; no audio files. All of it goes through one limiter. Object sounds sit clearly above the music.

- Every pick-up, landing, drawer and tear has a sound of .08 to .75 s. Soft surfaces are lower and duller, small things higher.
- `sound(soft, weight, pickup)` for touch, `hiss(...)` for plastic, air and cloth (inside `sound/sounds.js`: give your sound a name there, like `slip`), `voice` on the item for its own small sound (very quiet, at most half a second; its last value `true` means only on something hard, and the stool, bed, rug and drawers are soft).
- Sound starts with the first press, stops when the tab is hidden, and has its own switch, separate from music.
- `checks/music.mjs` measures level. A meter is not an ear: always say when nobody has listened.

## Screen

The screen shows the room. Everything else is paper at the edges.

| | Value |
| --- | --- |
| Text | Nunito 800; titles Fraunces 600; the letter Kalam |
| Ink / paper | `#573a31` on `#fff9e9`; small labels `#a5573d` |
| Hint | one line, `#fff9e9` on `#4e3229`, at the top between the title and the round buttons, where nothing lies that you can pick up. Gone after about 3.5 s, or as soon as you did what it says. It moves to the bottom only while the thing in your hand is behind it. What you have done once is not explained again (`teach()`) |
| Main action | green `#427d6d` in cards, `#376e60` over the room, cream or white text |
| Card | radius 18 px, border `#77463055`, a 3 px solid lower edge plus a soft shadow |
| Buttons | round, 44 px, line icons 2.1 px with round ends. At least 44 px on touch |
| Star | `#ffc456` with a brown edge |

Every button has a `title` and `aria-label` with its key. At most seven round buttons, and there are seven now: a new mechanic shares the big button that Cut tape and Tear open use. Nothing covers an object the player needs. With reduced motion, things arrive at once.

## Words

- English only, short, warm, no exclamation marks except when finished. "Tap a flat pack to tear it open."
- Name the thing, not the system: "Too tall for the drawer", never "Invalid placement".
- The parent is "Mom". Place names and Indonesian objects without an English word keep their name, spelled the same everywhere.
- The help card stays at three short paragraphs plus the key list. A new mechanic adds at most one sentence.
- A letter: a date, "My darling,", three paragraphs of one to three short sentences, one object that matters, one thing to do tonight.
