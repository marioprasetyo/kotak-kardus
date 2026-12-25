# Kotak Kardus · A beginner’s guide to directing the game

**Today we have a playable prototype.** It answers a small question. Is it satisfying to take five keepsakes out of one box and make a room feel like home?

Open [the local room](http://127.0.0.1:5173/) on a laptop. Click the rabbit, move it to the bed and click again, or drag it in one gesture. Try moving it within the bed. Hold an item and use E or right-click to turn it. Drag the background to look around, scroll to zoom, press C for close-ups and R for the whole room. Use the question mark for settings and to repack. Refreshing the page starts over.

## What to look for on your first playtest

1. **Pick up the rabbit by an ear.** Does it feel connected to your hand? Compare it with the clock. If they feel too similar, say which should feel heavier.
2. **Move one item to three places.** Watch the shadow. Does it tell you where the object will land? Can you leave it where you intended? Try a crowded shelf, too.
3. **Press C twice from the starting view.** Look at the uniform. Does the fabric hang from the shoulders? Are the cuffs too thick? Point to the place that looks wrong.
4. **Finish with an arrangement you like.** Can you tell what the stars mean? Does the memory feel personal? Try Keep decorating, then View memory.

## The words we use

| What you notice | Game development term | Feedback you can give |
| --- | --- | --- |
| The physical shape of a 3D object | Modeling | “The sleeves should droop and the cuffs should be thinner.” |
| The pattern printed on it | Texture | “Make the flowers smaller and leave more cream between them.” |
| How its surface catches the light | Material | “The cotton looks shiny. Give it a soft, matte finish.” |
| How light and shade show depth | Lighting | “Keep the sunlight warm, but make the inside of the wardrobe a little darker.” |
| How much of the room is visible | Camera framing | “Show me more of the floor when I open the drawer.” |
| How things move | Animation | “Let the drawer slow down gently before it stops.” |
| How an action feels under your hand | Game feel | “The bus should follow my hand sooner, with less swinging.” |
| What stops two objects passing through each other | Collision | “The diary clips through the books when I turn it.” |
| What happens when the object jumps to a preset position | Snapping | “Let me slide the clock along the shelf without snapping to a point.” |
| What the game shows or plays after an action | Feedback | “Give a quiet tap when the clock touches wood.” |
| Buttons, menus and the completion screen | User interface, or UI | “Keep the photo, but make the stars smaller.” |
| How smoothly the picture moves | Frame rate, measured in FPS | “It stutters when I open the wardrobe, especially on the first try.” |

## From prototype to a polished release

“AAA” usually describes a production’s scale and resources. For this project we can use specific quality checks.

| Stage | What we make | How we know it works |
| --- | --- | --- |
| 1. Concept | An original life story across Asian towns, with an Indonesian childhood and belongings that travel through time. | We agree on the emotional experience and the player’s main action. |
| 2. Playable prototype · now | One real-time 3D bedroom, five items, optional stars and a completion card. | A new player can unpack and rearrange things without help. Test this with people who haven't seen the project. |
| 3. Vertical slice | One small chapter with the intended final quality. Refine the clothes and furniture, add meaningful keepsakes, storage, sound, save and resume, and a finished memory. | We can play the chapter from beginning to end, reload it, and still enjoy arranging the room. Check frame times on average integrated-graphics laptops. |
| 4. Production tools | Reusable furniture, fabric patterns, placement rules and a way to author new rooms. | Build a second, different room and check how much work it takes. Use that result to estimate the proposed 24 chapters. |
| 5. Production | Build the approved chapters in small groups. Give each place its own daily objects, sounds, light and story. | Playtest each group for pacing and repetition. Measure actual playtime before promising a total. |
| 6. Alpha | The entire story is playable through the ending. | Every chapter is reachable. Test old saves and unfinished rooms. |
| 7. Beta and polish | Fix confusing moments, visual flaws, performance, accessibility and browser problems. | Test on several laptop types. Measure the slow frames during busy actions as well as the average. |
| 8. Release | Check the package, approve the title and build, upload a private OpenGame preview, review it, then publish with approval. | Confirm the public link works on another machine and that progress survives a reload. |

## A prompt you can reuse

> When I [action], I notice [problem]. I want it to feel like [real-life comparison]. Keep [what you like]. I’ll know it works when [what I can see, hear or do].

For example, “When I drag the school shirt, it moves like a wooden board. I want the sleeves to hang down as if I’m holding it by the hanger. Keep the white fabric and red badge. When I stop moving, the sleeves should sway once and settle.”

You can also send a screenshot and circle one problem. You never need to name a shader, a physics algorithm or a 3D modeling tool.

## Prototype boundaries

Only five objects are movable. The clothes and furniture are part of the scenery. The toy motion uses a spring while held and a short animated landing. A simple footprint checks for free space on supported surfaces. There is no full fabric simulation, stacking, persistence or second chapter yet. The game currently favors desktop and landscape screens.

Stars follow the current layout. The rabbit likes the bed or stool, the duck likes the mat or wardrobe, the diary and clock like the desk or wardrobe, and the bus likes the floor or mat. These are initial design choices. Every clear supported location counts toward completion.
