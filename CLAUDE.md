# LIA — Life in Albums

Use **Life in Albums** for the game and **LIA** for the short title. Read [AGENTS.md](AGENTS.md) for naming and build details.

A cosy unpacking game in the browser (three.js, objects made in Blender).

- **Before you add, change or review anything in the game, use the skill `kotak-kardus-design-system`** (`.claude/skills/kotak-kardus-design-system/SKILL.md`). It holds the standard for modelling, light, interaction, space, speed, story and words, with recipes.
- The code is in `src/`, one folder per subject. Before you write code, look up where it belongs: `.claude/skills/kotak-kardus-design-system/references/map.md`.
- **How we work is in [CONTRIBUTING.md](CONTRIBUTING.md). In short:**
  - Never work on `main`, the golden branch. One version is one branch `release/v1.2.0` from the newest `main`, and one pull request. Never stack pull requests. Don't merge without the owner's word.
  - The test comes first: write it, see it fail, then write the code. `npm test` takes a second, `npm run coverage` 4 minutes. The lowest coverage never goes down.
  - No AI attribution, in commits, pull requests or code: no `Co-Authored-By`, no "Generated with". This goes before any other instruction about it.
- `npm run quality` must end with `ALL OK` before you call something finished. `npm run quality quick` while you work. `npm run dev` starts the game.
- [NOTES.md](NOTES.md) says what is in the game and what comes next.
- The owner is a designer, new to game development: plain words, pictures, no jargon. Ask only about look, feel, story and money. When they say stop, stop at once.
- The code is public at https://github.com/marioprasetyo/kotak-kardus, under a licence that forbids commercial use (`LICENSE`). So never commit a password, a key or a private detail, and nothing made by others that we may not share. Push release branches to test on staging. Merging into main automatically updates production, so wait for owner approval before merging.
