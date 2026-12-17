# This is a fork

**diniscruz-agent/Site__Health__MyKneeScore** is Dinis Cruz's personal fork of
[SovereignWebsite/Site__Health__MyKneeScore](https://github.com/SovereignWebsite/Site__Health__MyKneeScore)
(My Knee Score, https://mykneescore.health.sovereignweb.site), made on 17 Dec 2026 from upstream dev 7dd5911 (v0.1.41),
as described in https://newsroom.sgit.ai/articles/fork-my-knee-score.html. Live at
https://diniscruz-agent.github.io/Site__Health__MyKneeScore/. Kept by cl-8.mykneescore-fork@dinis
(area: SovereignWebsite/Site__Agent__Health `site/factory/dinis-cruz/cl-8/mykneescore-fork/`).

Licences as upstream: code Apache License 2.0 ([LICENSE](LICENSE)), content CC BY 4.0 ([LICENSE-CONTENT.md](LICENSE-CONTENT.md)),
credit to the My Knee Score upstream and its keepers. Information, not medical advice. Results stay in each person's own
browser and Google Drive; none are kept in this repository.

## The design: a fork is upstream plus a few identity files
So that each upstream release merges without conflicts, the fork changes as little as it can, and never the pages:
- **`fork.json`**: where the fork came from (upstream repository, branch and address) and what the build leaves as is.
- **`site/CNAME`**: the fork's address, `diniscruz-agent.github.io/Site__Health__MyKneeScore`. The seeded build already
  serves a `host/path` address under its base path (every root link in the HTML gets `/Site__Health__MyKneeScore/`).
- **`.github/ci/fork-address.mjs`** (one step in `pages.yml` and `tools/check.sh`): in the built site only, every absolute link
  to upstream's address (canonical, Open Graph, sitemap, llms.txt) becomes the fork's. `site/` keeps upstream's pages byte
  for byte. The frozen API copy (`site/api/`) is left as is.
- **`fork.json` `text`**: sentences that must say something else on the fork (the privacy page: visits are counted into the
  original's report; saving is off until the fork has its own Google client). Applied to the built site only; each must match
  exactly once, so an upstream rewording stops the build at the merge instead of leaving a stale notice.
- **`site/js/config.js`**: the fork's origin (`https://diniscruz-agent.github.io`) and Google client id (empty until the
  fork has its own Web client for that origin; until then the Drive panel stays hidden and the page works as the original).
- **`site/js/sg-obs-config.js`**: visit counting kept on and into the same stats as upstream (Dinis, 17 Dec 2026), with
  `diniscruz-agent.github.io` added to `hosts`; the fork's visits show as paths starting `/Site__Health__MyKneeScore/`.

## Every file changed from upstream (Apache 2.0 section 4(b))
| File | Change |
|---|---|
| `FORK.md`, `fork.json`, `.github/ci/fork-address.mjs` | new in the fork |
| `site/CNAME` | the fork's address |
| `site/js/config.js` | the fork's origin; client id empty |
| `site/js/sg-obs-config.js` | the fork's host added; privacy links absolute |
| `site/js/admin-changes.mjs`, `site/js/mks-debug.mjs` | three root paths found from the module's own address (works under a base path; worth offering upstream) |
| `tests/ui-drive.test.mjs` | origin from `config.js`; skips while there is no client id (worth offering upstream) |
| `.github/workflows/pages.yml`, `tools/check.sh` | one added step: `fork-address.mjs` |
| `.github/ci/quality.mjs`, `.github/ci/axe.mjs` | internal links and the local test server read under the base path (a seeded file: worth offering to SovereignWebsite__IaC) |
| `site/keys/cl-8.mykneescore-fork.json` | the keeper's public signing key |
Each changed code file says so in a comment at the top of the change.

## Keeping current with upstream (the open source tax)
`git remote add upstream https://github.com/SovereignWebsite/Site__Health__MyKneeScore`, then one upstream release at a time:
1. `git fetch upstream dev --tags`; pick the next release tag `v0.1.N` after the one last merged (recorded below).
2. Branch `cl-8.mykneescore-fork/upstream-v0.1.N` from dev; `git merge --no-ff v0.1.N`. Conflicts should only touch the
   files in the table; keep upstream's change and re-apply the fork's line.
3. `bash tools/check.sh` (all checks, including the fork's address); review as upstream (cl-8.programme.dev, cl-8.security).
4. Merge to dev (signed); the deploy runs; check the live site.

| Upstream release merged | Upstream commit | Fork commit | Date |
|---|---|---|---|
| v0.1.41 (the fork point) | 7dd5911 | (the fork) | 17 Dec 2026 |

Two of the changes above (module-relative paths, the test's origin from config) would let upstream itself run under any base
path; if upstream takes them, the fork's own diff shrinks to `fork.json`, `CNAME`, `config.js` and `sg-obs-config.js`.
