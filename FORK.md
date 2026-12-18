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

## The rule: the fork's own things live in two folders
Dinis, 17 Dec 2026: "really try to keep your changes in easy to see and maintain areas/folders". So:

| Where | What |
|---|---|
| `fork/` | everything the fork adds to how the site is built and checked: `fork.json` (where it came from, wording, bar, menu), `build.mjs` (the build step), `run.sh` (build then tests; the one step `pages.yml` and `tools/check.sh` call) and `tests/` |
| `site/fork/` | pages only the fork has (served at `/Site__Health__MyKneeScore/fork/`), such as proposals for upstream |
| `FORK.md` | this file |

Upstream's own files are changed only where there is no other way, by a line or two, each marked with a
"Changed in the fork" comment and listed below. Upstream's pages (`site/*.html`) are never edited, so each upstream release
merges without conflicts.

## Every customisation is reversible with the switch
Dinis, 17 Dec 2026: "the customisations need to be 100% reversible with that toggle". The fork bar has a switch,
**Customisations: on/off** (`site/fork/js/toggle.js`, kept in this browser only). Off, this copy behaves as the original:
- the build never removes anything: what the fork hides is marked `fork-hide` (shown when off), what it adds is marked
  `fork-only` (hidden when off), and the fork's pages show a note and do nothing while off;
- data stays the original's: the check-in saves results exactly as the original does; anything new (the knee scale) goes to
  spreadsheets of its own, which the original never reads, so switching never strands or changes a result;
- not switchable, because the copy needs them to work: its address, its sign-in setup, and the true sentences about where
  its visit counts go (`fork.json` `text`).
`fork/tests/toggle.test.mjs` checks it on the built site: on, off (the original's menu, no check-in), across pages, on again.
Every new customisation follows the same rule and gets its own line in that test.

## Sign-in and the account's other sites (FK-R5)
The Google client's origin `https://diniscruz-agent.github.io` covers every GitHub Pages site of the diniscruz-agent account, not
only this repository. Dinis chose to keep the github.io address (17 Dec 2026), so every Pages repository in that account is held
to this fork's standard: signed commits, `bash tools/check.sh`, code review and a security scan before dev.

## How it works
- **`site/CNAME`** holds the fork's address, `diniscruz-agent.github.io/Site__Health__MyKneeScore`. The seeded build already serves a
  `host/path` address under its base path (every root link in the HTML gets `/Site__Health__MyKneeScore/`).
- **`fork/build.mjs`** (one step in `pages.yml` and `tools/check.sh`, after the build) changes the built site only:
  1. every absolute link to upstream's address (canonical, Open Graph, sitemap, llms.txt) becomes the fork's; `site/api/` (the
     frozen API copy) is left as is;
  2. `fork/fork.json` `text`: sentences that must say something else on the fork (the privacy page: visits are counted into the
     original's report; My Scores: the note before sign-in loads names this site). Each must match exactly once, so an upstream
     rewording stops the build at the merge instead of leaving a stale notice;
  3. `fork/fork.json` `bar`: the fork bar on every page (but the API's): which copy this is, **the same page on the original**
     (Dinis: "an easy way to move between the fork and the original one"), What differs (`site/fork/`), Debug. Plain links and
     `site/fork/fork.css`, no script. The fork's own pages (`site/fork/`) keep their links to the original as written;
  4. `fork/fork.json` `menu_hide`: top-menu items hidden while customisations are on (Female Knee Score, Paediatrics,
     Advanced scores; Dinis, 17 Dec 2026); marked, not removed, so the switch shows them again.
- **`site/js/config.js`**: the fork's origin (`https://diniscruz-agent.github.io`) and Google client id: upstream's own Web client,
  with the fork's origin added by Dinis (17 Dec 2026). Same Cloud project, so the fork reads the same Drive data.
- **`site/js/sg-obs-config.js`**: visit counting kept on and into the same stats as upstream (Dinis, 17 Dec 2026), with
  `diniscruz-agent.github.io` added to `hosts`; the fork's visits show as paths starting `/Site__Health__MyKneeScore/`.

## Every upstream file changed (Apache 2.0 section 4(b))
| File | Change | Could go upstream? |
|---|---|---|
| `site/CNAME` | the fork's address | no (identity) |
| `site/js/config.js` | the fork's origin; upstream's client id; storePrefix and spreadsheetTitle from the persona in use (`site/fork/js/persona.mjs`; the original's values for the main persona and when customisations are off) | no (identity) |
| `site/js/sg-obs-config.js` | the fork's host added; privacy links absolute | the host is now in upstream's template too (Site__Template__Observability 98bbfaa) |
| `.github/workflows/pages.yml`, `tools/check.sh` | one added step: `bash fork/run.sh _site` | yes: a no-op without `fork/` |
| `site/js/admin-changes.mjs`, `site/js/mks-debug.mjs` | three root paths found from the module's own address | yes |
| `.github/ci/quality.mjs`, `.github/ci/axe.mjs` | internal links and the local test server read under the base path | yes (seeded by SovereignWebsite__IaC) |
| `tests/ui-drive.test.mjs` | origin from `config.js`; skips with no client id | yes |
| `site/keys/cl-8.mykneescore-fork.json` | the keeper's public signing key (new) | no |

If upstream takes the "yes" rows, the fork's diff to upstream files shrinks to `site/CNAME`, `config.js` and `sg-obs-config.js`.

## Keeping current with upstream (the open source tax)
`git remote add upstream https://github.com/SovereignWebsite/Site__Health__MyKneeScore`. Upstream dev is merged as it moves,
one step at a time:
1. `git fetch upstream dev`; branch `cl-8.mykneescore-fork/upstream-<short sha>` from dev; `git merge --no-ff upstream/dev`.
   Conflicts can only touch the files in the table; keep upstream's change and re-apply the fork's line.
2. `bash tools/check.sh` (all checks, the fork's build step included; a `text` find that no longer matches stops it here).
3. Review as upstream (cl-8.programme.dev, cl-8.security), merge to dev (signed), check the live site, add a row below.

| Upstream merged | Upstream commit | Fork merge | Date |
|---|---|---|---|
| v0.1.41 (the fork point) | 7dd5911 | (the fork) | 17 Dec 2026 |

## Pages only the fork has
- [`site/fork/personas.html`](site/fork/personas.html) (`js/personas-page.mjs`, `js/persona.mjs`, `personas.css`): add, pick, rename and
  remove personas (names and ids in this browser only). A persona's data uses the app-data prefix `mykneescore-<id>` (id "p" and
  six letters or digits, so no name can clash) and "My Knee Score results (<name>)". The bar shows the persona in use.
- [`site/fork/check-in.html`](site/fork/check-in.html) (`site/fork/js/check-in.mjs`, `check-in.css`): every question on one page, set
  to the last saved answers, changes marked, score and its change; details shown, not asked; a 0 to 10 scale per knee (0 to 2
  discomfort, 3 to 6 stiffness, 7 to 10 pain) in its own spreadsheet, "My Knee Score knee scale". Results are saved as the
  original saves them. Tested in `fork/tests/check-in.test.mjs`.
- [`site/fork/index.html`](site/fork/index.html): What differs: what is different now, what Dinis asked for next, how the fork is kept.
- [`site/fork/data-import-export.html`](site/fork/data-import-export.html): a proposal for upstream, importing and exporting a
  person's data (Dinis, 17 Dec 2026).
