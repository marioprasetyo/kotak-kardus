# LIA — Life in Albums

Use **Life in Albums** as the game name and **LIA** as its short title. The full display title is **LIA — Life in Albums**. The domain is **lifeinalbums.lol**. Use this identity in the game, artwork, screenshots, docs, release notes, and handoffs.

- **Lia** is the character. **My First Room** is Chapter 01. Keep their spelling in story text.
- **Kotak Kardus Studio** is the studio credit. Older files may call the game “Kotak Kardus” or “A Little Piece of Home”. Those are former working titles.
- Existing storage keys, repository paths, deployment identifiers and Supabase project names have technical uses. Preserve them during branding changes so returning players keep their stories.

Read HANDOFF.md first when present and follow its reading order. Otherwise read CLAUDE.md, CONTRIBUTING.md, NOTES.md and the project design system in .claude/skills/kotak-kardus-design-system/SKILL.md before making game changes. Follow the release and test rules in those files.

The active 54-item version uses `npm run dev:story` and `npm run build:story`. Edit the overrides in `story/`, shared code and assets in `src/` and `public/`, and player accounts in `supabase/client/`. The generated `.story-preview/` is replaced on startup. The original 32-item version still uses `npm run dev`.

Production at `https://lifeinalbums.lol/` uses the Cloudflare Worker `life-in-albums` and `wrangler.story.json`. See the live story section in NOTES.md before any owner-approved deployment. Push release/* for guest-only staging at https://staging.lifeinalbums.lol/. Merging the tested release into main automatically publishes production. Wait for the owner to approve merging.
