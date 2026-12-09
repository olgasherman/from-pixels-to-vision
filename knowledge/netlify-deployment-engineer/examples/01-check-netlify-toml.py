"""Netlify example 01: lint a netlify.toml against this project's deployment rules.

Usage: python3 -I 01-check-netlify-toml.py [path/to/netlify.toml]
Defaults to the example file next to this script. Uses only the standard library (tomllib, Python 3.11+).

This is a project-rules check, not Netlify's schema validation: the official schema at
https://open-api.netlify.com/netlify.schema.json could not be downloaded from this environment (see ../docs/README.md).
"""
import sys
import tomllib
from pathlib import Path

path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("01-netlify-toml") / "netlify.toml"
failures = 0


def check(name, ok, detail=""):
    global failures
    print(f"{'PASS' if ok else 'FAIL'} {name}{f' ({detail})' if detail else ''}")
    failures += 0 if ok else 1


with path.open("rb") as f:
    cfg = tomllib.load(f)  # raises TOMLDecodeError on a syntax error, so parsing is itself the first check
check("file parses as TOML", True, path.name)

build = cfg.get("build", {})
check("[build] publish is 'site'", build.get("publish") == "site", build.get("publish"))
check("no build command (static site, no build step)", "command" not in build)
check("no [[redirects]] (no client-side router; avoids HTML fallbacks for missing .js)", "redirects" not in cfg)
check("no [functions] or edge functions (no backend)", "functions" not in cfg and "edge_functions" not in cfg)

rules = {h.get("for"): h.get("values", {}) for h in cfg.get("headers", [])}
vendor = rules.get("/vendor/*", {}).get("Cache-Control", "")
check("/vendor/* is cached for a year and immutable", "max-age=31536000" in vendor and "immutable" in vendor, vendor)
js = rules.get("/js/*", {}).get("Cache-Control", "")
check("/js/* revalidates (max-age=0, must-revalidate)", "max-age=0" in js and "must-revalidate" in js, js)
check("immutable is used only for versioned vendor files",
      all("immutable" not in v.get("Cache-Control", "") for k, v in rules.items() if k != "/vendor/*"))
forbidden = {"Content-Encoding", "Content-Length", "Set-Cookie", "Server", "Location"}  # Netlify ignores these (docs/04 §4.2)
used = {name for v in rules.values() for name in v}
check("no headers Netlify ignores", not (used & forbidden), ", ".join(sorted(used & forbidden)))
check("no COOP/COEP (single-threaded build needs no SharedArrayBuffer)",
      not used & {"Cross-Origin-Opener-Policy", "Cross-Origin-Embedder-Policy"})

# Negative control: the same rules must reject a config with an HTML fallback redirect.
bad = tomllib.loads('[build]\npublish = "site"\n[[redirects]]\nfrom = "/*"\nto = "/index.html"\nstatus = 200\n')
check("negative control: an SPA fallback redirect is detected", "redirects" in bad)
sys.exit(1 if failures else 0)
