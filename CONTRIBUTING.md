# How we work

`main` is the **golden branch**: it always works, and nobody writes in it. Everything arrives through a pull request that passed every test.

## One version, one branch, one pull request

1. Start from the newest `main`, on a branch named after the version you are making:

   ```bash
   git switch main && git pull
   git switch -c release/v1.2.0
   npm version 1.2.0 --no-git-tag-version
   ```

   The branch and `package.json` carry the same number. The first number is for a new game, the middle one for something new in it, the last one for a repair.
2. Do all the work for that version there.
3. Open **one** pull request to `main`. Never stack one on top of another: if the next work needs this, merge this first.
4. When the tests pass and it is merged, the branch is done. The next version starts at step 1.

Commits and pull requests say what changed and why, and name only people. No AI attribution: no `Co-Authored-By` for a tool, no "generated with".

## The test comes first

1. **Write the test** for what the game should do. Run it and **see it fail**. A test that never failed proves nothing.
2. Write just enough code to make it pass.
3. Tidy up, with the tests still passing.

A mistake in the game? First a test that shows it, then the repair.

| What you change | Where its test goes | Run it with |
| --- | --- | --- |
| A rule: what fits where, how things rest, numbers, settings | `tests/`, plain and fast | `npm test` (a second), or `npm run test:watch` |
| Something you do with a mouse, a finger or keys | A player in `checks/`, a robot that plays the game | `node checks/drag.mjs`, with the game running |
| How something looks, or how fast it is | `checks/`, on a real screen | `npm run quality` |

Code that decides something is easiest to test apart from the screen, like `hand/row.js` and `hand/place.js`.

`npm run coverage` (about 4 minutes) shows how much of the game the tests use, and makes a page that shows every line: index.html in the folder `coverage/lines`. There is a lowest number, `LEAST` in `checks/coverage.mjs`. It may go up, never down.

## What GitHub does by itself

**Every pull request** ([ci.yml](.github/workflows/ci.yml)): is the code in order, does it build, do the fast tests and the players pass, and is there enough coverage? The report appears under the pull request. Without a pass it can't be merged.

GitHub's computers have no graphics card, so there the players play without a picture. Look, light and speed are only checked by `npm run quality`, on a computer with a screen. Run it before you open the pull request.

## Staging and production

1. Push the version branch with `git push -u origin HEAD`. Each push to `release/*` runs the [Release workflow](.github/workflows/release.yml) and updates [staging](https://staging.lifeinalbums.lol/). Staging is public and asks search engines to skip it. It uses guest saves only. Never put private data in the build.
2. Open one pull request to main. Check the Release run and play the staged room. Wait for the required tests and the owner's approval. Update the branch with main and stage again if the source changed.
3. Merge to main to publish [Life in Albums](https://lifeinalbums.lol/). The production job checks that the Git tree matches a successful staging deployment, rebuilds with the production login settings and verifies the published files over HTTPS. A changed tree or unsuccessful staging run stops promotion. Tags do not deploy.
4. For recovery, choose a known good version of the affected Worker in Cloudflare under Deployments and roll back. Fix the source on a new release branch before the next promotion.

The two GitHub environments are staging (release branches) and production (main). Each has its own CLOUDFLARE_API_TOKEN limited to a single Worker, plus CLOUDFLARE_ACCOUNT_ID. Only production has VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Google secrets remain in Supabase. Workers versions are uploaded without changing DNS. Use the story and staging Wrangler configurations for their respective Workers. The default Wrangler file belongs to the historical room.
