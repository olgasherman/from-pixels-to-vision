"""Sable example 02: check text contrast of the design tokens with the WCAG 2.x formula.

Reads the token values from 01-glass-control-layer/tokens.css (light and dark), so the check and the CSS cannot drift.
Glass is translucent, so text on glass is checked against the WORST backdrop: the tint alpha-composited
over pure white and over pure black content (any photo lies between those).

Formula (WCAG 2.2 definitions of "relative luminance" and "contrast ratio"; Understanding SC 1.4.3 and 1.4.11):
  channel c = v/255;  c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4
  L = 0.2126 R + 0.7152 G + 0.0722 B;   ratio = (L1 + 0.05) / (L2 + 0.05)
Thresholds: 4.5:1 for normal text (SC 1.4.3 AA), 3:1 for large text and UI component boundaries (SC 1.4.11).
"""
import re
import sys
from pathlib import Path

CSS = (Path(__file__).with_name("01-glass-control-layer") / "tokens.css").read_text()
failures = 0


def check(name, ok, detail=""):
    global failures
    print(f"{'PASS' if ok else 'FAIL'} {name}{f' ({detail})' if detail else ''}")
    failures += 0 if ok else 1


def parse_tokens(block):
    toks = {}
    for name, value in re.findall(r"--([\w-]+):\s*([^;]+);", block):
        value = value.strip()
        if m := re.fullmatch(r"#([0-9a-fA-F]{6})", value):
            h = m.group(1)
            toks[name] = (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 1.0)
        elif m := re.fullmatch(r"rgb\((\d+) (\d+) (\d+) / ([\d.]+)\)", value):
            toks[name] = (*map(int, m.groups()[:3]), float(m.group(4)))
    return toks


light_css, dark_css = CSS.split("@media (prefers-color-scheme: dark)", 1)
light = parse_tokens(light_css)
dark = {**light, **parse_tokens(dark_css.split(".glass", 1)[0])}


def lin(v):
    c = v / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def luminance(rgb):
    r, g, b = rgb[:3]
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def ratio(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def over(top, bottom):
    """Source-over compositing of an RGBA token onto an opaque color, in 8-bit sRGB as browsers blend by default."""
    a = top[3]
    return tuple(round(t * a + b * (1 - a)) for t, b in zip(top[:3], bottom[:3]))


# Sanity checks of the formula against known values.
check("formula: black on white is 21:1", abs(ratio((0, 0, 0), (255, 255, 255)) - 21) < 1e-9)
r767 = ratio((0x76,) * 3, (255,) * 3)
check("formula: #767676 on white is the well-known ~4.54:1", abs(r767 - 4.54) < 0.01, f"{r767:.2f}")
check("dark-mode tokens were parsed", dark["text-primary"] != light["text-primary"], f"{len(dark)} tokens")

WHITE, BLACK = (255, 255, 255, 1.0), (0, 0, 0, 1.0)
for mode, t in (("light", light), ("dark", dark)):
    for fg in ("text-primary", "text-secondary", "accent"):
        r = ratio(t[fg], t["surface-content"])
        check(f"{mode}: {fg} on content surface ≥ 4.5:1", r >= 4.5, f"{r:.2f}:1")
    for fg in ("text-primary", "text-secondary"):
        worst = min(ratio(t[fg], over(t["glass-tint"], bg)) for bg in (WHITE, BLACK))
        check(f"{mode}: {fg} on glass, worst backdrop ≥ 4.5:1", worst >= 4.5, f"{worst:.2f}:1")
        r = ratio(t[fg], t["glass-fallback"])
        check(f"{mode}: {fg} on reduced-transparency fallback ≥ 4.5:1", r >= 4.5, f"{r:.2f}:1")
    r = ratio(t["swatch-border"], t["surface-content"])
    check(f"{mode}: swatch border vs surface ≥ 3:1 (SC 1.4.11), so white or black swatches stay visible", r >= 3, f"{r:.2f}:1")

# Negative control: a much thinner tint fails over black content, which is why glass stays off content.
r = ratio(light["text-primary"], over((255, 255, 255, 0.25), BLACK))
check("negative control: 25% white glass over black content fails for dark text", r < 4.5, f"{r:.2f}:1")
sys.exit(1 if failures else 0)
