# Deployment: From Pixels to Vision

Owner: `netlify-deployment-engineer` (Dex). Research: `docs/04-netlify-deployment.md`. Pre-deploy check results: `docs/reviews/dex-deploy-check.md`.
Labels: ✅ verified (docs) · 🔎 verified (run) · 🧮 derived · ⚠️ assumption.

Status: **ready for the user's first deploy** (pre-deploy check, `docs/reviews/dex-deploy-check.md`). **No Netlify site has been created and nothing has been deployed.** The user deploys next.

## 1. What is deployed

- Publish folder: `site/` (13,717,769 bytes, 24 files). There is no build step and no build command. 🔎 (`du`, `find`)
- `netlify.toml` at the repo root sets `publish = "site"` and all headers. Netlify reads it at deploy time. ✅ (`docs/04 §4.2`)
- Pages: `/` (`index.html`), `/how-it-works.html`, `/resources.html`. No redirects, no SPA fallback, no functions.
- Vendored file `site/vendor/opencv-4.13.0.js` (committed unchanged):
  - Size 10,964,323 bytes. SHA-256 `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0`. 🔎 (matches §1.1 of the research)
- There is no `.wasm` file. The Wasm is embedded as base64 in the JS file. 🔎
- Re-check before any commit: `bash knowledge/netlify-deployment-engineer/examples/02-verify-vendor-checksum.sh site/vendor/opencv-4.13.0.js`

## 2. Deploy with Git continuous deployment (recommended)

Deploys run from `main` through Netlify's Git integration. Pushes to `main` deploy. Pull requests get Deploy Previews. ✅ (`docs/04 §4.1`)

Do **not** run a manual `netlify deploy --prod` on a Git-linked site. The next push overwrites it. ✅ (`docs/04 §Deploy`)

### 2.1 Before you start (user)

1. Commit and push `main` to `https://github.com/olgasherman/from-pixels-to-vision`. The deploy reads what is on `main`. The commit must contain `netlify.toml` and `site/vendor/opencv-4.13.0.js`. Check with `git ls-files netlify.toml site/vendor`.
2. Confirm the vendored file on `main` still matches the checksum in §1 (`git show main:site/vendor/opencv-4.13.0.js | sha256sum`).

### 2.2 Connect the repository in the Netlify UI (user)

These are account actions. Dex does not perform them. Button and menu labels may differ slightly in the current Netlify UI (⚠️ labels not checked against the live UI).

1. Sign in at <https://app.netlify.com>.
2. Choose **Add new project** → **Import an existing project** → **Deploy with GitHub**.
3. Authorise the Netlify GitHub app if asked. Approve only the repository `olgasherman/from-pixels-to-vision`.
4. Select the repository **`olgasherman/from-pixels-to-vision`**.
5. Set the deploy settings exactly as below:

| Setting | Value |
|---|---|
| Branch to deploy | `main` |
| Base directory | **(empty)** |
| Build command | **(empty)** |
| Publish directory | `site` |
| Functions directory | **(empty)** |

6. Click **Deploy** (or **Deploy site**). Wait until the deploy log reports success.
7. Copy the site URL (`https://<site-name>.netlify.app`). Write it into §5 and the handoff.

`netlify.toml` overrides the UI values. The UI and the file must agree, and they do now. ✅ (`docs/04 §4.2`)

Optional: keep Deploy Previews on (default for Git-linked sites ⚠️ not checked in the live UI). A preview is a review copy, not production.

### 2.3 After the deploy (user or Dex)

Run the checklist in §5. Then hand the URL to `qa-test-engineer` for the live smoke test.

## 3. Alternative: drag and drop (no Git link)

Use this only for a one-off copy. It is not the release route.

1. Open <https://app.netlify.com/drop>. ✅ (`docs/04` lists drag and drop as a deploy method)
2. Drag the **`site/` folder** (not the repository root) onto the page. If the repository root is dropped, `index.html` is not at the publish root, and the site breaks.
3. Netlify gives a new site with a random name. It is **not** linked to GitHub. Pushes to `main` will **not** deploy it.
4. ⚠️ **Headers may be missing.** A dropped folder does not include the repository-root `netlify.toml`, so the `Cache-Control`, `Content-Type` and security headers in §4 may not apply. Check with §5 (the `immutable` line for the vendor file is the test). If the headers are missing, do not use drag and drop for this release. The fix would be a `_headers` file inside `site/`, which is a change to `site/` and needs the owner's approval. ⚠️ Not tested on this project.
5. Do not mix a drag-and-drop site with the Git site. Use one site for the release.

## 4. Alternative: CLI (only with the user's approval)

```bash
npm install -g netlify-cli        # or: npx netlify-cli ...
netlify login
netlify deploy --dir=site        # draft deploy, returns a preview URL
netlify deploy --dir=site --prod # production; only with the user's approval, and not on a Git-linked site
```

- ✅ `netlify deploy` does not run a build command. (`docs/04 §4.1`)
- ⚠️ Whether the CLI applies the repo-root `netlify.toml` headers when `--dir=site` is used is unverified. Check with §5 on the draft URL first.
- If the site is linked with the CLI, `.netlify/` stays out of Git. `.gitignore` already has `.netlify/`. 🔎

## 5. Post-deploy verification checklist

Set the URL once, then run the commands. Replace `<site-name>` with the real name.

```bash
SITE=https://<site-name>.netlify.app
```

| # | Command | Expected |
|---|---|---|
| 1 | `curl -sI "$SITE/"` | `200`; `content-type: text/html`; `cache-control: public, max-age=0, must-revalidate`; `x-content-type-options: nosniff` |
| 2 | `curl -sI "$SITE/vendor/opencv-4.13.0.js"` | `200`; `content-type` is JavaScript; `cache-control: public, max-age=31536000, immutable` |
| 3 | `curl -sI "$SITE/js/worker/cv-worker.js"` | `200`; JavaScript `content-type`; `cache-control: public, max-age=0, must-revalidate` |
| 4 | `curl -sI "$SITE/js/app.js"` | `200`; JavaScript `content-type`; `must-revalidate` |
| 5 | `curl -sI "$SITE/css/app.css"` | `200`; `text/css`; `must-revalidate` |
| 6 | `curl -sI "$SITE/samples/fruit-table.png"` | `200`; `image/png`; `cache-control: public, max-age=86400` |
| 7 | `curl -s -o /dev/null -w '%{http_code}\n' "$SITE/js/missing.js"` | `404` (not `200` with HTML) |
| 8 | `curl -s -o /dev/null -D - -H 'Accept-Encoding: br, gzip' "$SITE/vendor/opencv-4.13.0.js" \| grep -i '^content-encoding'` | `content-encoding: br` or `gzip` ⚠️ not yet seen live |
| 9 | `curl -s -o /dev/null -w 'bytes on the wire: %{size_download}\n' -H 'Accept-Encoding: br, gzip' "$SITE/vendor/opencv-4.13.0.js"` | About 3.5 MB (🧮 gzip -9 gives 3,543,365 bytes locally). Not 10,964,323 |
| 10 | `curl -s --compressed "$SITE/vendor/opencv-4.13.0.js" \| sha256sum` | `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0` |
| 11 | Open `$SITE/` in Chrome, DevTools → Console | The engine status reads **ready** (`<html data-engine="ready">`). No `SyntaxError` or `init-error` |
| 12 | Reload with DevTools → Network, **Disable cache** unticked | `opencv-4.13.0.js` shows from cache, not the network |

Commands 1–7 and 10 were run against the local emulator (`node tests/serve.mjs`), which applies the same headers but does not compress. 🔎 Command 8 and 9 only make sense on the live site.

Also check `/`, `/how-it-works.html` and `/resources.html` load with status 200 and no 404 in the Network panel.

Record each result with the date, browser version and the exact value. Use the evidence labels.

## 6. Local preview

```bash
node tests/serve.mjs 4173        # http://127.0.0.1:4173 (applies netlify.toml headers)
```

- 🔎 `tests/serve.mjs` applies the `[[headers]]` from `netlify.toml`. Checked this session: `/vendor/*` immutable, `/js/*` revalidate, 404 for missing files.
- ⚠️ `python3 -m http.server -d site 8080` does **not** apply the headers. Do not use it to test caching.

## 7. Configuration summary (`netlify.toml`)

| Path | Header | Value |
|---|---|---|
| `/*` | `X-Content-Type-Options` | `nosniff` |
| `/*` | `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `/*` | `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `/*.js`, `/*.mjs` | `Content-Type` | `text/javascript; charset=utf-8` |
| `/*.wasm` | `Content-Type` | `application/wasm` (defensive; no `.wasm` is deployed) |
| `/`, `/*.html` | `Cache-Control` | `public, max-age=0, must-revalidate` |
| `/vendor/*` | `Cache-Control` | `public, max-age=31536000, immutable` |
| `/js/*`, `/css/*` | `Cache-Control` | `public, max-age=0, must-revalidate` |
| `/samples/*` | `Cache-Control` | `public, max-age=86400` |

Deliberately absent: redirects or an SPA fallback, functions, password or basic auth, COOP/COEP, and a CSP.

## 8. Open assumptions (⚠️) to confirm on the live site

| # | Assumption | How to verify | Status |
|---|---|---|---|
| A1 | Netlify accepts the ~11 MB single file | Deploy log shows no size error; command 2 returns 200 | open |
| A2 | Netlify compresses `.js` in transit (`br`/`gzip`) | Commands 8 and 9 | open |
| A3 | The `[[headers]]` `Content-Type` for `/*.js` is applied | Command 3 | open |
| A4 | `/*.html` and `/` apply to the HTML pages | Command 1 | open |
| A5 | The `/samples/*` rule matches `site/samples/*` | Command 6 | open |
| A6 | Netlify's `/js/*` and `/*.js` patterns match nested paths such as `/js/steps/step5.js` | Run `curl -sI "$SITE/js/steps/step5.js"` and check `must-revalidate` | open |
| A7 | Drag and drop of `site/` applies the repo-root `netlify.toml` headers | Command 2 on the dropped site (§3) | open, expected not to apply |
| A8 | The CLI applies the repo-root headers with `--dir=site` | Command 2 on a draft URL (§4) | open |

Once a row is confirmed, the label in `docs/04 §4.3–4.4` moves to 🔎 with the command used. That update is for the next Dex run after the live check. It is not part of this file.

## 9. Decisions and future ideas

- **No CSP in this release.** The Wasm needs `'wasm-unsafe-eval'` and the worker needs `worker-src 'self'`, but this has not been tested in Chromium on the built app. CLAUDE.md says no CSP unless tested. Future idea: ship `Content-Security-Policy-Report-Only` after Quinn's test, then enforce it.
- **No COOP/COEP.** The single-threaded build does not use `SharedArrayBuffer`. 🧮 (`docs/04 §4.6`)
- **No password protection.** Basic auth disables caching for the whole site. ✅ (`docs/04 §4.5`)
- **No redirects or functions.** A catch-all redirect would serve HTML for a missing `.js`, which causes `SyntaxError`s. ✅ (`docs/05 §5.2`)
- **Minor, not blocking:** `/favicon.ico` returns 404 and no page declares an icon, so browsers log a 404 on the live site. Fix is a favicon in `site/` plus a `<link rel="icon">` in the HTML, which belongs to the frontend owner.
- **Minor, not blocking:** `site/samples/README.md` is published (plain text, no secrets). It is a developer note and can stay.
- **Future:** a Service Worker for offline use. Out of scope. (`docs/04 §4.5`)

## 10. Checklist

- [ ] `site/vendor/opencv-4.13.0.js` checksum passes (`02-verify-vendor-checksum.sh`). 🔎 pass in the pre-deploy check.
- [ ] `netlify.toml` lint passes (`01-check-netlify-toml.py`). 🔎 pass in the pre-deploy check.
- [ ] `.netlify/` is in `.gitignore`. 🔎 pass.
- [ ] Commit and push `main` (user).
- [ ] Netlify UI matches §2.2 (user, account action).
- [ ] Deploy succeeds; URL recorded.
- [ ] §5 commands 1–12 recorded with the live URL.
- [ ] Engine reaches `ready` on the live URL.
- [ ] Hand the live URL to `qa-test-engineer` for the smoke test.
