# Repeated-bout PAPE Moderator Results Explorer

Interactive supplementary statistical results for the manuscript:

**Does Post-activation Performance Enhancement Persist Across Repeated Within-session Bouts? A Systematic Review and Multilevel Meta-analysis**

The manuscript is under peer review/revision. This preparation does not assert publication, acceptance, authorship metadata, publication date, copyright, or a DOI.

## Access status

This repository is intended to remain **PRIVATE**, with GitHub Pages **DISABLED**, until the owner explicitly authorizes public release. No workflow, webhook, scheduled job, or automatic publication hook is supplied. A private repository must not be treated as a private Pages website.

Repository identity: `stanhe4/PAPE-Moderator-Explorer`.
Expected future URL (NOT a published or verified public site): `https://stanhe4.github.io/PAPE-Moderator-Explorer/`.

## Contents and provenance

The website files were taken from the supplied `PAPE_Moderator_Explorer_Website.zip`. Its README identifies Supplementary Statistical Results Tables S16–S27 as the source. The underlying manuscript tables were not supplied for independent verification. No statistical re-estimation was performed.

- `index.html`: original standalone English viewer, with embedded data and no external dependencies.
- `subgroup.csv`: 180 records (45 per framework).
- `omnibus.csv`: 64 records (16 per framework).
- `pairwise.csv`: 180 records (46, 46, 44, 44 per framework).
- `validation/original-sha256.json`: hashes recorded directly from the original archive.
- `validation/integrity.json`: exact-string, order, NA and duplication verification.
- `validation/browser-local.json`: actual built-in Chromium testing, including limitations.
- `scripts/`: local integrity/browser validation and the manually gated future publisher.
- `.nojekyll`: avoids unnecessary Jekyll processing when publication is authorized.

The four frameworks are Baseline / Slope, Baseline / Final-set, CON / Slope and CON / Final-set, corresponding to the four baseline/CON-referenced slope/final-set analyses. All original numeric text, decimal places and NA values are preserved. The scientific HTML and CSV files are byte-for-byte unchanged.

## Use locally

Open `index.html` directly in a modern browser. Choose an analysis tab, framework, moderator and result filter. Search rows; click a column header to sort. Export downloads the displayed table as CSV; Copy table copies TSV. No backend, database, ChatGPT sign-in or network resource is needed by the viewer.

For an HTTP browser test use `python3 -m http.server 8765 --bind 127.0.0.1` from the parent directory, then open the local `/PAPE-Moderator-Explorer/` path. Do not expose the server to other interfaces or use a public tunnel.

## Reproduce validation

```sh
python3 scripts/verify-data.py
npm install --ignore-scripts --package-lock=false
npx playwright install chromium
node scripts/browser-test.cjs --output local-test
```

Node/Playwright are development-only dependencies. Python 3, Git and GitHub CLI are used by preparation/publication tools. The website itself has no runtime dependencies. Standalone browser launch was blocked in the preparation sandbox; the equivalent recorded desktop checks were performed using the built-in Chromium browser. Mobile viewport verification remains pending. See `TEST_REPORT.md`.

## Version policy

Preparation version: **v1.0.0** (2026-11-26, Asia/Shanghai). Resolve the exact commit with `git rev-list -n 1 v1.0.0`; the delivered deployment report records that SHA. The version tag is a scientific snapshot and must never be moved or force-pushed. The full archive is kept locally. No GitHub Release or Zenodo record is created by this package.

Future updates require a new commit and version tag. Preserve v1.0.0 and its ZIP/hash manifest. Before changing the root viewer, copy the v1.0.0 website files into `versions/v1.0.0/` from the tag, preserving their exact bytes, and verify that version path publicly after authorized publication. This keeps the manuscript-specific interactive version available while root content evolves. A tag/ZIP preserves source; it does not automatically host an old interactive website.

## Publication and archival

Follow `PUBLISH_GUIDE.md`. `scripts/publish.py` defaults to preflight; actual publication additionally requires `--publish`, an exact repository argument, and a human typing a confirmation phrase at an interactive terminal. It has not been run in publication mode. Changing visibility exposes **all Git history**, not only the current files.

Zenodo is a separate future step. No record will be published, license selected, or author metadata entered without further verified information and owner approval.

## Licensing

No code or data license is assigned. Licensing and permissions remain for the authors to decide before public release.
