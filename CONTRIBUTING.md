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

**Every version tag** ([release.yml](.github/workflows/release.yml)): the same tests, then it builds the game and puts it online as a Cloudflare Worker. **From then on anyone can play it**, so only the owner decides when:

```bash
git switch main && git pull
git tag v1.2.0
git push origin v1.2.0
```

The tag has to be the version in `package.json`, and already in `main`. To go back to an older version, open the Worker `kotak-kardus` in Cloudflare and choose Rollback under Deployments.

It needs two secrets, once, in the repository on GitHub under Settings, Secrets and variables, Actions:

| Name | What it is |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | The number of your Cloudflare account |
| `CLOUDFLARE_API_TOKEN` | A key that may only change Workers: in Cloudflare, Account API tokens, Create Token, "Edit Cloudflare Workers" |

They never go in a file or in a message.
