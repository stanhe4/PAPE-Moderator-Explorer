# PUBLISH_GUIDE — private preparation and manual public release

Repository identity: `stanhe4/PAPE-Moderator-Explorer`.
Expected future website: `https://stanhe4.github.io/PAPE-Moderator-Explorer/`.
**This is an expected address, not a verified publication URL. Do not cite it as available yet.**

## Current privacy policy

Keep the repository Private and Pages disabled until the owner explicitly authorizes publication. Do not enable a public preview, create a public Release, install a scheduled publication job, or connect an automatic Zenodo release integration. A private repository alone does not make its Pages website private. This package contains no Actions workflow or publication automation.

## 1. Finish private upload if authentication is pending

Use GitHub CLI from the official vendor distribution. The preparation environment downloaded gh v2.106.0 macOS arm64 into the task's `work/tools/gh_2.106.0_macOS_arm64/bin/gh` and validated its SHA-256 against GitHub's official release asset digest. Its isolated configuration is in `work/gh-config`, outside this repository. Never upload that directory.

In your own terminal, from the task directory, use the full gh path if it is not on PATH, or install gh officially. Authenticate using the browser, never paste a token into chat:

```sh
gh auth login --hostname github.com --git-protocol https --web
gh auth status
gh api user --jq .login
```

If using the preparation CLI, set `GH_CONFIG_DIR` to the task's absolute `work/gh-config` path and call the downloaded binary. The preparation host's system proxy is `http://127.0.0.1:7897`; if direct GitHub access times out and that proxy is still configured and running, set `HTTPS_PROXY` and `HTTP_PROXY` to that address in this terminal only. Do not commit proxy or credential settings.

Confirm the authenticated login is `stanhe4`. Check whether the repository already exists:

```sh
gh repo view stanhe4/PAPE-Moderator-Explorer --json nameWithOwner,visibility,isEmpty,defaultBranchRef
```

If it exists, inspect content and visibility and STOP for review; do not overwrite, delete or force-push. An error is not proof of absence: distinguish authentication/network errors from a confirmed 404. Only if absence is confirmed, from this isolated repository directory:

```sh
gh repo create stanhe4/PAPE-Moderator-Explorer --private --source=. --remote=origin --disable-issues --disable-wiki
git -c 'credential.helper=!gh auth git-credential' push -u origin main
git -c 'credential.helper=!gh auth git-credential' push origin v1.0.0
gh api repos/stanhe4/PAPE-Moderator-Explorer --jq '{private,visibility,default_branch,has_pages,permissions}'
```

Use the full verified CLI path in the Git credential helper if necessary; never embed an access token in a remote URL or command. Do not run `gh auth token` or display credentials. Expected state is `private: true`, `visibility: private`, default branch `main`, `has_pages: false`, admin/push permission true. Confirm `/repos/stanhe4/PAPE-Moderator-Explorer/pages` returns 404 with an authenticated admin request. Confirm anonymous repository/HTML/CSV requests return no file content. A private repo link returning 404 anonymously is expected, not a publication failure.

No Pages configuration request should be sent at this stage. An empty `.nojekyll`, root `index.html` and the manual script constitute publication readiness, not an activated website.

## 2. Local pre-publication verification

Prerequisites: Git, GitHub CLI, Python 3, Node/npm, a functioning Chromium automation environment. Do this outside a sandbox that blocks Chromium MachPort startup:

```sh
npm install --ignore-scripts --package-lock=false
npx playwright install chromium
python3 scripts/verify-data.py
node scripts/browser-test.cjs --output local-test
python3 scripts/publish.py
```

The last command is **read-only preflight**: it does not change visibility or Pages settings. It verifies the immutable v1.0.0 tag, clean main checkout, remote identity/main commit, admin permission, data bytes and local browser interactions. It requires a completed private upload. Output directories are ignored by Git.

Before publication, complete the pending 390px/375px mobile tests and clipboard-denied fallback in the standalone script. Inspect desktop/mobile screenshots. Resolve actual functionality problems without altering statistical data; record and review any HTML technical change and its before/after hash. The supplied integrity manifest intentionally fails if scientific-file bytes change. Do not update its original hashes to conceal a change: retain the original manifest and add an explicit reviewed derivative manifest/new version.

## 3. Final human authorization and publication

Only after author/journal approval and explicit owner authorization, review **all files and ALL Git history**, verify no participant data, unpublished manuscript drafts, credentials or unrelated local files exist, and run this command yourself:

```sh
python3 scripts/publish.py --publish --confirm-repository stanhe4/PAPE-Moderator-Explorer
```

The script then requires a human at an interactive terminal to type exactly:

```text
PUBLISH stanhe4/PAPE-Moderator-Explorer v1.0.0
```

Without the flag, exact repository argument AND exact interactive phrase, it cannot publish. It is not registered anywhere to run automatically. The script has not been run in publication mode during private preparation.

After confirmation, it will:

1. Change this repository's visibility to Public. This immediately exposes all committed history.
2. Configure GitHub Pages with branch `main`, root `/`, legacy branch build.
3. Poll the build status and check the actual Pages URL/source, then enforce HTTPS.
4. Fetch HTML and all CSV files anonymously over HTTPS, require 200/HTML rendering content type and original SHA-256 hashes.
5. Run real desktop/mobile browser interactions, all 424 displayed cells, CSV downloads and clipboard tests against the public URL.
6. Save `local-test/public/publication.json`, screenshots and browser report. It prints `PUBLIC VERIFIED` only after those checks pass.

Publication is not an atomic private-to-verified operation: public exposure begins at step 1. If a later step fails, data are already public. Stop, inspect the error and seek help; automatic rollback cannot retract copies. Do not assert public success until actual anonymous HTTPS and interactions pass.

The initial script pins v1.0.0. Any subsequent version must receive a separately reviewed guide/script update, new tag and explicit publication approval.

## 4. Official web fallback (only after explicit authorization)

If API permissions cannot configure Pages, open the repository and perform:

1. Settings → General → Danger Zone → Change repository visibility → Make public; complete GitHub's confirmation.
2. Settings → Pages → Build and deployment → Source: Deploy from a branch.
3. Branch: `main`; folder: `/ (root)`; Save.
4. Wait for the Pages build in Actions/Pages, inspect any build errors, and enable Enforce HTTPS when available.
5. Copy GitHub's actual published URL. Confirm it equals the expected identity, then run:

```sh
node scripts/browser-test.cjs --url https://stanhe4.github.io/PAPE-Moderator-Explorer/ --output local-test/public
```

Open the actual URL in a signed-out/incognito browser as an additional human check. Do not use raw.githubusercontent.com, a download link, localhost or a preview URL as the manuscript's website reference.

## 5. Freeze the paper version and make updates

Never move/delete `v1.0.0` or force-push. Preserve the delivered full ZIP, original hash manifest and commit SHA. A Git tag is not itself a hosted interactive version.

Before changing root website content, extract only `index.html`, `subgroup.csv`, `omnibus.csv`, `pairwise.csv` from `v1.0.0` into `versions/v1.0.0/`, preserving bytes. Add `.nojekyll` if needed. Independently verify these files against the original manifest, test the version URL after approved publication, and cite that version URL and/or a version-specific archival DOI. Root may then represent a newer explicitly approved version, with a new tag and changelog; retain the manuscript-specific URL unchanged. Do not silently revise statistical results.

## 6. Optional Zenodo preservation — no publication now

Prepare the exact v1.0.0 ZIP, its SHA-256, commit SHA, four scientific-file hashes, README, CHANGELOG and test report. Ask the owner to verify creators/order, ORCID affiliations if used, title, description, related manuscript identifier only if verified, version and code/data license permissions. No license or authors are assigned by this package.

Prefer a manual Zenodo draft after future approval. Inspect uploaded content, confirm access/embargo and metadata with the owner, and stop before Publish until separately authorized. Record the resulting real version-specific DOI only after publication. Keep a distinction between version DOI and concept DOI.

Do not turn on GitHub–Zenodo release integration now: its enabled repositories automatically ingest/archive new releases. Do not create a Release as a shortcut. See official [Zenodo integration documentation](https://help.zenodo.org/docs/github/enable-repository/).

## Official references

- [Configuring a branch/root publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Creating Pages and private-source public-site warning](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
- [Pages REST API](https://docs.github.com/en/rest/pages/pages)
- [GitHub CLI repository visibility command](https://cli.github.com/manual/gh_repo_edit)

No availability guarantee is made for any ordinary website URL. Preserve the frozen local/repository version and consider a separately approved archival deposit.
