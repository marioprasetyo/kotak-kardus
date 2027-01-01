# LIA — Life in Albums

A cosy unpacking game in the browser. Yogyakarta, 1995: your first own room, a few cardboard boxes, and all the time in the world to make it a home.

![The finished room](.claude/skills/kotak-kardus-design-system/references/pictures/room-finished.jpg)

Cut the tape, take things out one by one and give each a place. No timer, no wrong answers. It plays on computers, tablets and phones held sideways.

[Play **Life in Albums**](https://lifeinalbums.lol/). The first chapter is **My First Room**. Guest progress stays in the browser you play in.

The live story includes the opening film, sketchbook and 54 belongings. After installing dependencies, run `npm run dev:story` and open http://127.0.0.1:5192/. See [the save guide](supabase/README.md) for account setup.

## Start the original room

You need [Node.js](https://nodejs.org).

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Find your way

| | |
| --- | --- |
| [NOTES.md](NOTES.md) | What is in the game and what comes next |
| [PLAN.md](PLAN.md) | The plan, step by step |
| [Character Bible](docs/characters/README.md) | Family portraits and proposed album scenes for 30 chapters (Indonesian, story spoilers) |
| [The design system](.claude/skills/kotak-kardus-design-system/SKILL.md) | The standard for everything you see, hear and touch |
| [The map](.claude/skills/kotak-kardus-design-system/references/map.md) | Where everything is in the code |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How we work: branches, tests first, pull requests, versions |
| `npm test` | The fast tests, a second |
| `npm run coverage` | How much of the game the tests use, about 4 minutes |
| `npm run quality` | Every check. It has to end with `ALL OK` |

Made with [three.js](https://threejs.org) and [Blender](https://www.blender.org).

## Licence

You may look, learn, play and change things for yourself. You may not earn money with it: not with the game, the code or the objects. The exact terms are in [LICENSE](LICENSE) (PolyForm Noncommercial 1.0.0). For anything commercial, ask first.
