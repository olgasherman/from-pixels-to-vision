# Vendoring OpenCV.js and checking a live deploy

Reference note for `netlify-deployment-engineer`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| OpenCV 4.13.0 release | <https://github.com/opencv/opencv/releases/tag/4.13.0> | GitHub (Step 4) |
| Prebuilt `opencv.js` | <https://docs.opencv.org/4.13.0/opencv.js> | downloaded in Step 4 via the docs zip; checksum recorded in `docs/01 §1.1` |
| Create deploys | <https://docs.netlify.com/deploy/create-deploys/> | Netlify MCP coding context + Step 4 research |
| MDN `SubtleCrypto.digest()` | <https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest> | mdn/content source |

## Vendoring
- File: `site/vendor/opencv-4.13.0.js`, the **official** build only, never a CDN link at runtime (no third-party requests).
- 🔎 Expected size **10,964,323 bytes**, SHA-256 `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0`.
- 🔎 run (`../examples/02-verify-vendor-checksum.sh`): size and hash match; it is not an HTML error page; the Wasm is embedded; a one-byte change is rejected.
- Commit it in the Foundations phase (≈ 10.5 MiB is fine for Git; no Git LFS needed). Knowledge examples must **not** commit it; they take a path via `OPENCV_JS`.

## Deploy flow
- Git continuous deployment from `main`, with Deploy Previews for pull requests (`docs/04`). There is no build command.
- ⚠️ The ~11 MB single file is assumed to be accepted (no documented per-file limit was found). Confirm on the first deploy.

## Post-deploy checks (run `../examples/03-check-headers.sh https://<site>.netlify.app`)
| Check | Expected |
|---|---|
| `/vendor/opencv-4.13.0.js` status and type | 200, `text/javascript` (or `application/javascript`) |
| its `cache-control` | contains `max-age=31536000` and `immutable` |
| its `content-encoding` | `br` or `gzip` (⚠️ an assumption until seen; the script checks it only on `https://`) |
| worker script `cache-control` | `must-revalidate` |
| missing `.js` | 404 |
- Then hand over to `qa-test-engineer` for the live smoke test (`docs/05 §5.7`).
