# Netlify static config, headers and caching

Reference note for `netlify-deployment-engineer`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| File-based configuration | <https://docs.netlify.com/build/configure-builds/file-based-configuration/> | Netlify MCP coding context + Step 4 research (docs.netlify.com blocked here) |
| Custom headers | <https://docs.netlify.com/manage/routing/headers/> | same |
| Caching overview | <https://docs.netlify.com/build/caching/caching-overview/> | same |
| `netlify.toml` JSON schema | <https://open-api.netlify.com/netlify.schema.json> | **Not accessible** from this environment |
| MDN `Cache-Control` | <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control> | mdn/content source |
| MDN HTTP caching | <https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching> | mdn/content |
| MDN `Content-Type` | <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Type> | mdn/content |
| Project research | `docs/04` (all sections) | repository |

## Configuration
- ✅ (`docs/04 §4.2`) `netlify.toml` at the repo root; `[build] publish = "site"`; no `command` is needed for a static site. The `"$schema"` key is for editors and "Netlify ignores the key".
- ✅ Headers in `netlify.toml` are global (not per-context). Netlify ignores some header names (`Content-Encoding`, `Content-Length`, `Set-Cookie`, `Server`, `Location`).
- 🔎 run (`../examples/01-check-netlify-toml.py`): the example config passes the project's rules; an SPA-style `/* → /index.html` redirect is detected as a violation. Such a fallback would serve HTML for a missing `.js` and cause confusing `SyntaxError`s (`docs/05`).

## Caching
- ✅ MDN `Cache-Control`: `immutable` "indicates that the response will not be updated while it's fresh". Safe **only** for a file whose name carries its version: `/vendor/opencv-4.13.0.js` → `public, max-age=31536000, immutable`.
- App files (`index.html`, `js/*`, `css/*`) use `public, max-age=0, must-revalidate`, so a deploy is visible at once and the HTML and worker never mismatch.
- ✅ (`docs/04 §4.5`) Netlify's CDN invalidates on each deploy.
- 🔎 run (`../examples/03-check-headers.sh`, against the **local emulation**): OpenCV is served `text/javascript` with `immutable`, the worker revalidates, and a missing script returns 404, not an HTML fallback.

## MIME
- The worker and `importScripts` need JavaScript MIME (`docs/04 §4.4`). Netlify serves `.js` correctly by default. Don't rename the vendor file.
- No `.wasm` file is deployed (single-file build), so no `application/wasm` rule is needed. Add one only if a split build is ever used.
