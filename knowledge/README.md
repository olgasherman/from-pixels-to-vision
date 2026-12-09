# Knowledge folders

Per-agent reference material for the ten agents in `.claude/agents/`. Every agent definition has a **"Before you answer"** section that tells the agent to read its whole folder, plus `test-results.md`, before it plans or answers, and to prefer this material over recollection.

```
knowledge/
├── README.md               ← this index
├── test-results.md         ← generated: which examples ran and what they checked
├── tools/
│   ├── run-examples.mjs    ← test runner (local server + headless Chromium + node/python/bash)
│   └── example-harness.js  ← check()/finish() helpers for browser example pages
└── <agent-name>/
    ├── docs/               ← reference notes: official sources, how each was read, labelled claims
    └── examples/           ← 2–3 small worked examples for the role
```

Labels are the same as in `docs/` (`evidence-based-docs` skill): ✅ official docs · 🔎 source read or code run · 🧮 derived · ⚠️ assumption.

**These examples are reference patterns, not application code.** Implementation has not started. Each owner adapts the patterns in its own phase.

## Running the examples
```bash
OPENCV_JS=/path/to/opencv-4.13.0.js node knowledge/tools/run-examples.mjs          # all
ONLY=indexeddb-expert OPENCV_JS=/path/to/opencv-4.13.0.js node knowledge/tools/run-examples.mjs   # one agent
```
- `OPENCV_JS` defaults to `site/vendor/opencv-4.13.0.js`, which is vendored in the Foundations phase. The runner refuses any file whose SHA-256 is not the official 4.13.0 build (`docs/01 §1.1`). The 10.5 MiB file is **not** committed with the knowledge folders.
- The runner serves `knowledge/` on a random local port, maps `/vendor/opencv-4.13.0.js` to `OPENCV_JS`, emulates the proposed `netlify.toml` cache headers, and serves `/wrong-mime/*` as `application/octet-stream` for the MIME example.
- It needs Node 22, Python 3.11+ (`tomllib`), `curl`, `sha256sum`, and Playwright with Chromium. The `meta-agent` example 01 also uses the `claude` CLI if present.

## Inventory: tested and untested
**23 of 23 runnable examples pass** (`test-results.md`, 2026-12-09, headless Chromium 158, Node 22.23, Python 3.13). Only Chromium was used; Firefox and Safari are untested.

| Agent | docs/ | Example | Status |
|---|---|---|---|
| `opencv-js-expert` | 01 runtime, Mat & memory · 02 color spaces & HSV ranges · 03 inRange, masks, coverage | 01 pixel → BGR/HSV (12 colors) | ✅ tested (browser) |
| | | 02 threshold, mask, wrap-around, coverage | ✅ tested (browser) |
| | | 03 `delete()` discipline and heap growth | ✅ tested (browser) |
| `webassembly-expert` | 01 modules & memory · 02 workers, loading, messaging | 01 Wasm module basics (hand-assembled module, `grow` detaches) | ✅ tested (Node) |
| | | 02 load OpenCV once in a classic worker (+ failure modes) | ✅ tested (browser) |
| | | 03 Wasm MIME + transfer vs copy | ✅ tested (browser) |
| `indexeddb-expert` | 01 versions & upgrades · 02 transactions, stores, Blobs · 03 quotas & reset | 01 save / list / restore / delete (reference store module) | ✅ tested (browser) |
| | | 02 blocked upgrade, `versionchange`, `VersionError` | ✅ tested (browser) |
| | | 03 reset all and `storage.estimate()` | ✅ tested (browser). ⚠️ The `QuotaExceededError` handler is a pattern only: quota was never exceeded |
| `frontend-engineer` | 01 image pipeline · 02 modules & throttling · 03 accessible controls | 01 downscale 12 MP → 1600 px, paint mask | ✅ tested (browser) |
| | | 02 rAF throttle + latest-wins `jobId`s | ✅ tested (Node) |
| | | 03 accessible hue slider + number field | ✅ tested (browser) |
| `qa-test-engineer` | 01 Playwright patterns · 02 verification backlog status | 01 wait for engine + HSV fixtures | ✅ tested (Playwright) |
| | | 02 synthetic PNG fixture → exact coverage | ✅ tested (Playwright) |
| | | 03 keyboard walkthrough + accessibility tree | ✅ tested (Playwright) |
| `netlify-deployment-engineer` | 01 config, headers, caching · 02 vendoring & live checks | 01 `netlify.toml` + rules lint | ✅ tested (Python). Project rules only, not Netlify's schema |
| | | 02 vendor checksum | ✅ tested (bash) |
| | | 03 header checks with curl | ✅ tested against the **local emulation**; ⚠️ not yet run against Netlify |
| `ui-designer-apple-liquid-glass` (Sable) | 01 Liquid Glass & materials · 02 color, type, contrast, tokens | 01 glass on the control layer only (tokens.css) | ✅ tested (browser, computed styles) |
| | | 02 WCAG contrast of the tokens | ✅ tested (Python) |
| | | 03 coverage-meter component spec | 📝 **UNTESTED**: design document |
| `ux-designer-apple-hig` (Wren) | 01 onboarding, layout, controls, loading · 02 feedback, alerts, writing · 03 five-stage journey map | 01 step 4 flow spec | 📝 **UNTESTED**: design document |
| | | 02 Save/Delete/Reset microcopy | 📝 **UNTESTED**: design document |
| | | 03 step-unlock state model | ✅ tested (Node) |
| `meta-agent` | 01 subagents & skills · 02 validation tools and their limits | 01 validate the team; `claude plugin validate` limits | ✅ tested (bash) |
| | | 02 validator catches injected defects | ✅ tested (bash) |
| `orchestrator` | 01 delegation with subagents · 02 phase gates & scope | 01 Foundations parallel plan | 📝 **UNTESTED**: process document |
| | | 02 handoff review and rejection | 📝 **UNTESTED**: process document |
| | | 03 scope-guard decision entries | 📝 **UNTESTED**: process document (hypothetical requests) |

## What running the examples changed
Running the examples overturned or settled several claims. Each correction was made at its source:
| Finding | Corrected in |
|---|---|
| `cv.Mat.prototype[Symbol.dispose]` is **not** set at runtime (Step 4 said it was). Use `try/finally`, never `using` | `docs/01 §1.8`, `docs/02 §2.6`, skill `wasm-memory-management` |
| `claude plugin validate` inspects **nothing** in `.claude/`, `.claude/agents` or `.claude/skills` (`"contents": []`, passes with broken YAML). Step 6's "validation passed" was vacuous | skill `agent-skill-authoring`; `validate_team.py` docstring; `meta-agent/docs/02` |
| A 72 % glass tint fails WCAG 4.5:1 for secondary text over dark content; 85 % passes | Sable `tokens.css` |
| HIG *Alerts*: Cancel is never the default; a deliberately chosen destructive action is not destructive-styled | Wren example 02 |
| Orange = HSV 15,255,255 and pink = 0,127,255 exactly (Step 4 assumption) | `docs/01 §1.4` |
| Verification backlog items 1, 2, 5 and 6 are verified in Chromium; 3 and 4 are still open | `docs/README.md` → Status after Step 7 |
| A runner that serves pages must not use `spawnSync` for child tests (it blocks the server) | `tools/run-examples.mjs`, `qa-test-engineer/docs/01` |

## Sources that could not be read directly
Network policy blocked several official sites from this environment. Each was read through its official source repository or another official channel instead, and every note says how it was read.
| Site | Status | What was used instead |
|---|---|---|
| docs.opencv.org | blocked | GitHub `opencv/opencv` @ 4.13.0 doc sources; the official prebuilt `opencv.js` (checksum-verified) |
| developer.mozilla.org | blocked | GitHub `mdn/content` markdown sources (the same text) |
| developer.apple.com HIG pages | HTML needs JavaScript | Apple's JSON content endpoint for each page, flattened to text (18 pages) |
| w3.org (WCAG Understanding, ARIA APG) | blocked | GitHub `w3c/wcag` and `w3c/aria-practices` sources |
| playwright.dev | blocked | GitHub `microsoft/playwright` docs sources |
| developer.chrome.com | blocked | GitHub `GoogleChrome/developer.chrome.com` archived sources (Step 4) |
| docs.netlify.com | blocked | Netlify MCP coding context and the Step 4 research in `docs/04` |
| **open-api.netlify.com/netlify.schema.json** | **not accessible** | none. `netlify-deployment-engineer` example 01 checks project rules, not the schema |
| **Professor's guide** (cvfinal-doc-scanner.netlify.app/guide) | **not accessible** (as in Step 4) | none. Its requirements are taken from the user's brief in `CLAUDE.md` |
| Claude Code docs (code.claude.com) | readable | the markdown versions of the pages (`sub-agents`, `skills`, `memory`, `best-practices`, `agent-teams`, `llms.txt`) |

## Limitations
- **Chromium only.** No Firefox or WebKit runs. IndexedDB, `backdrop-filter` and `prefers-reduced-transparency` behavior can differ.
- **Local server, not Netlify.** Load time (≈ 350 ms init) excludes the network; compression and real headers are unverified until the first deploy.
- **Small workloads.** The knowledge heap test uses 512×512 images in short loops. 🔎 The 1600×1200 × 200-job soak was run later by Quinn against the real worker (`tests/worker.test.mjs` W10, `tests/report.md`): the heap stayed flat at 134,217,728 B.
- **Not tested:** `QuotaExceededError`, `inRange` with plain-array bounds (🔎 `cv.Scalar` bounds throw a `BindingError`; bound Mats are required), screen-reader announcements, contrast on real photos (the formula check uses worst-case backdrops), and the untested design and process documents above.
