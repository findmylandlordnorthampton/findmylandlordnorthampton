"""Verify the semantic color tokens in app/globals.css meet WCAG AAA.

Every ink-* token must reach 7:1 on every surface it is allowed to sit on, and
line-strong must reach 3:1 (WCAG 1.4.11, non-text UI) — in both themes. Run after
changing any token value:

    python3 scripts/check_contrast.py

Exits non-zero if any pair fails. ALLOWED_PAIRS mirrors CLAUDE.md > Branding >
Color tokens; add a pair here before using a new ink/surface combination.
"""
import os
import re
import sys

CSS = os.path.join(os.path.dirname(__file__), "../app/globals.css")

TEXT_ON_BASE = ["ink-heading", "ink-accent", "ink-body", "ink-meta"]
ALLOWED_PAIRS = (
    [(ink, "surface-page", 7.0) for ink in TEXT_ON_BASE]
    + [(ink, "surface-raised", 7.0) for ink in TEXT_ON_BASE]
    + [("ink-hover", "surface-hover", 7.0), ("ink-hover-meta", "surface-hover", 7.0)]
    + [("line-strong", "surface-page", 3.0), ("line-strong", "surface-raised", 3.0)]
    + [("ink-header", "surface-header", 7.0), ("ink-header-meta", "surface-header", 7.0)]
)


def read_tokens(css, selector):
    """Hex values of --surface-*/--ink-*/--line-* declared in one top-level block."""
    match = re.search(re.escape(selector) + r"\s*\{(.*?)\n\}", css, re.S)
    if not match:
        sys.exit(f"No {selector} block in {CSS}")
    return {
        name: value.lower()
        for name, value in re.findall(r"--((?:surface|ink|line)-[\w-]+):\s*(#[0-9a-fA-F]{6})\s*;", match.group(1))
    }


def luminance(hex_color):
    def channel(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)


def contrast(a, b):
    hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def main():
    with open(CSS, encoding="utf-8") as f:
        css = f.read()

    light = read_tokens(css, ":root")
    failures = 0
    for theme, selector in (("light", ":root"), ("dark", ".dark")):
        # .dark only needs to redeclare tokens that change; anything missing inherits from :root
        tokens = light if selector == ":root" else {**light, **read_tokens(css, selector)}
        print(f"{theme}:")
        for fg, bg, minimum in ALLOWED_PAIRS:
            if fg not in tokens or bg not in tokens:
                print(f"  MISSING  {fg} on {bg}")
                failures += 1
                continue
            ratio = contrast(tokens[fg], tokens[bg])
            ok = ratio >= minimum
            failures += not ok
            print(f"  {'ok  ' if ok else 'FAIL'}  {ratio:5.2f} (min {minimum:g})  {fg} {tokens[fg]} on {bg} {tokens[bg]}")

    if failures:
        sys.exit(f"{failures} pair(s) below threshold")
    print("All pairs pass.")


if __name__ == "__main__":
    main()
