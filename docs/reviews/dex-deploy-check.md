# Pre-deploy check: From Pixels to Vision

Reviewer: `netlify-deployment-engineer` (Dex). Date: 2026-12-09. Checked at `main` `c77588e`. The first scan ran at `c108de8`. Re-run at `c77588e` gave the same results.
Tree note: `site/js/vision/client.js` has **uncommitted edits by another agent** (not reviewed by Dex, not touched). Re-run the browser check (§2) after those edits are committed, before the user deploys.
Labels: ✅ verified (docs) · 🔎 verified (run) · 🧮 derived · ⚠️ assumption.
No Netlify site was created and nothing was deployed. Nothing was committed.

## Verdict: READY for the user's first deploy

No blocking findings. Live header and compression checks cannot run until the user deploys (⚠️ A1–A8 in `docs/deployment.md §8`).

## Files changed by this check
| File | Change |
|---|---|
| `docs/deployment.md` | Rewritten: exact Netlify UI steps, curl checklist, drag-and-drop alternative, corrected local-preview advice |
| `docs/reviews/dex-deploy-check.md` | This file (requested by the orchestrator) |
| `netlify.toml` | **Not changed.** It already matches the final `site/` (see check 1) |
| `site/vendor/opencv-4.13.0.js` | **Not changed.** Checksum matches (see check 3) |

## 1. `netlify.toml` matches the final `site/`
| Item | Result | Evidence |
|---|---|---|
| `publish = "site"`, no build command | PASS | 🔎 `01-check-netlify-toml.py` (11/11 pass, incl. negative control) |
| `/vendor/*` immutable, one year | PASS | 🔎 `Cache-Control: public, max-age=31536000, immutable` on the local server |
| `/js/*`, `/css/*`, HTML revalidate | PASS | 🔎 every app file returns `max-age=0, must-revalidate` (curl sweep) |
| `/samples/*` one day, not immutable | PASS | 🔎 `public, max-age=86400` on both PNGs |
| JS MIME | PASS | 🔎 `text/javascript; charset=utf-8` on all 15 JS files under `site/js/` and on the vendor file. Both `text/javascript` and `application/javascript` are valid JS types ⚠️ live Netlify default not yet seen |
| `.wasm` MIME rule | PASS (defensive) | No `.wasm` file in `site/` (the Wasm is embedded). Rule is harmless |
| Security headers | PASS | 🔎 `nosniff`, `strict-origin-when-cross-origin`, `Permissions-Policy` on `/` |
| No redirects, functions, COOP/COEP, CSP, password | PASS | 🔎 lint; `tests/headers.test.mjs` 3/3 pass |
| Pages: `index.html`, `how-it-works.html`, `resources.html` | PASS | 🔎 all return 200; `/` serves `index.html` |

## 2. Local server with `netlify.toml` headers (`node tests/serve.mjs 4173`)
| Check | Result | Evidence |
|---|---|---|
| Every file in `site/` (24 files) returns 200 with the expected Content-Type | PASS | 🔎 curl sweep |
| Missing `.js` and missing vendor version return 404, not HTML | PASS | 🔎 `text/plain` 404 |
| Headless Chromium (`/usr/bin/google-chrome`, 158.0.8127.88) loads `/`, `/how-it-works.html`, `/resources.html` | PASS | 🔎 Playwright run, `dex-live-check.mjs` in the scratchpad |
| Engine reaches `ready` on `/` | PASS | 🔎 `<html data-engine="ready">` within the 30 s wait. The worker loaded `cv-worker.js`, `processing.js` and the vendor file |
| No failed requests, no 4xx/5xx, no console errors or page errors | PASS | 🔎 19 requests on `/`; 3 on each other page |
| No request leaves the local origin | PASS | 🔎 `foreign = 0` on all three pages. Requests were also routed: any non-local request would be aborted. The external links in `resources.html` open only on click (`target=_blank`) |

Not covered by the browser run: the sample-picture fetch in step 5 (`step5.js` line 247). Step 5 is locked until earlier steps are done. Both sample files were checked by curl (200, `image/png`). ⚠️ Quinn should exercise the sample button in the smoke test.

### Script issues found (not site failures)
- 🔎 `knowledge/netlify-deployment-engineer/examples/03-check-headers.sh` line 23 uses a knowledge-example path (`opencv-js-expert/examples/01-pixel-bgr-hsv/worker.js`) as a stand-in for the worker. On this server that path is a 404, so two checks fail (`revalidates`, `served as JavaScript`). The real worker `/js/worker/cv-worker.js` returns 200, `text/javascript`, `must-revalidate`. The example passed in `knowledge/test-results.md` only because that test server served the stand-in. **Owner: Theo (knowledge folder). Fix: point the script at `/js/worker/cv-worker.js`.** I did not edit it.
- 🔎 `tests/serve.mjs` has a hard-coded scratchpad fallback path for the OpenCV file. It is not used, because the vendored file exists. No action needed for the deploy.

## 3. Vendored OpenCV checksum
| Item | Result |
|---|---|
| SHA-256 `site/vendor/opencv-4.13.0.js` | 🔎 `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0`, matches `docs/deployment.md §1` and `docs/01 §1.1` |
| Size | 🔎 10,964,323 bytes, matches |
| Tracked in Git | 🔎 `git ls-files site/vendor` lists it; `git status` is clean |
| JS, not HTML; Wasm embedded; one-byte change rejected | 🔎 `02-verify-vendor-checksum.sh` 5/5 pass |

## 4. Publish size
| Measure | Value |
|---|---|
| `du -sb site` (apparent bytes) | 🔎 13,717,769 bytes (≈ 13.1 MiB, 24 files) |
| `du -sh site` (disk blocks) | 14M (block-rounded) |
| Vendored file, raw | 10,964,323 bytes |
| Vendored file, gzip -9 (local estimate) | 🧮 3,543,365 bytes (≈ 3.4 MiB). Brotli not available here. Netlify's transit size is ⚠️ unverified (A2) |

## 5. Secrets, personal data and ignore rules
| Check | Result | Evidence |
|---|---|---|
| No `.env`, keys, certificates, source maps, HEIC/JPEG photos, `node_modules` or symlinks under `site/` | PASS | 🔎 `find` with name filters returns nothing |
| Secret-pattern grep (keys, tokens, private-key headers, AWS and GitHub token shapes) | PASS | 🔎 only the word "token" in the design-token CSS and `step5.js` (no secret values). The vendored file was excluded: it has no `password` or `secret` strings |
| Sample images | PASS | 🔎 `autumn-garden.png`, `fruit-table.png` are generated, CC0 (`site/samples/README.md`) |
| `.netlify/` ignored | PASS | 🔎 `git check-ignore -v .netlify/` → `.gitignore:1` |
| `git ls-files` contains no `.env`, `.netlify`, `node_modules` or photos | PASS | 🔎 |

Note: `.gitignore` has no `.env` entry. No `.env` exists, so nothing is exposed now. Adding `.env*` is a reasonable hardening step. I did not edit `.gitignore` (not in my allowed files).

## 6. Non-blocking findings
| # | Finding | Owner | Suggested action |
|---|---|---|---|
| N1 | `/favicon.ico` returns 404 and no page declares an icon. Browsers log a 404 on the live site | Leo (`site/`) | Add a favicon and a `<link rel="icon">` |
| N2 | `03-check-headers.sh` stand-in path (see §2) | Theo | Point at `/js/worker/cv-worker.js` |
| N3 | Drag-and-drop of `site/` probably drops the repo-root `netlify.toml` headers (⚠️ A7) | Dex, user | Use the Git route. See `docs/deployment.md §3` |
| N4 | `/samples/README.md` is published. It is a dev note with no secrets | Leo | Optional |

## 7. Open assumptions to confirm on the live site
Listed in `docs/deployment.md §8` (A1–A8): deploy size acceptance, compression, JS MIME precedence, HTML and sample matching, nested-path matching for `/js/*`, drag-and-drop and CLI header behaviour. Each has a curl command in `docs/deployment.md §5`.

## Handoff: Dex → orchestrator (Maya)
Done: `docs/deployment.md` rewritten (Netlify UI steps for `olgasherman/from-pixels-to-vision`, base directory and build command empty, publish `site`; curl checklist; drag-and-drop route). This review written. `netlify.toml` and the vendored file unchanged. Nothing deployed, nothing committed.
Evidence: lint 11/11; checksum 5/5; headers test 3/3; curl sweep of all 24 files (200, correct types, no 404 on real files); Chromium load of 3 pages (engine ready, no foreign requests, no console errors); secret and ignore checks pass. Local server was stopped after the checks.
Interfaces: unchanged. Publish dir `site`; no build command; no redirects, functions or CSP.
Open assumptions: A1–A8 in `docs/deployment.md §8`. Live header, compression and size checks need the user's deploy.
Next: user commits and pushes `main`, then connects the repository in Netlify (`docs/deployment.md §2`). Then run §5 and hand the live URL to Quinn (`qa-test-engineer`) for the smoke test, including the step 5 sample button. Theo to fix the example script (N2). Leo to consider the favicon (N1).
