"""Builds every gmygym logo file from one definition, and the loading animations (motion.py).

Usage: python build_brand.py            (writes ../logo/*.svg, ../motion/*.svg, ../png/*.png, ../brand-board.html)
PNG export needs `pip install resvg-py`; SVGs are written either way.
glyphs.json holds the wordmark letters outlined from Archivo (build_glyphs.py writes it), so no
logo file depends on an installed font.
"""
import itertools, json, math, pathlib, re
import motion

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent
G = json.loads((HERE / "glyphs.json").read_text())

INK, COBALT, CORAL, CORAL_DEEP, WHITE, MIST, SLATE, SLATE_DARK = (
    "#0E1330", "#2F4BFF", "#FF6A52", "#F0492B", "#FFFFFF", "#F4F6FB", "#6B7391", "#9AA3C4")

# The mark: a kettlebell whose bell is two G's, the second turned half round. Each G ends in a
# wedge, its crossbar, and the two wedges meet across the middle as a bolt. The upper G carries
# the handle and is "gmy", the lower one is "gym", coloured as in the wordmark.
# Drawn on the 96 grid: the bell's centre, the ring's radius and weight, the wedges' depth and how
# far they reach past the middle, the turn of the bolt, and the gap the bolt cuts.
BELL, R, T, WEDGE, REACH, TURN, GAP = (48, 61), 20, 12, 12, .62, -35, 3
_ids = itertools.count(1)

def mark_parts(top, bottom):
    """The kettlebell of two G's in three pieces: (the lower G, the handle, the upper G with its
    crossbar), drawn in that order. top: the handle and the upper G, bottom: the lower G.
    The gaps are cut with masks, so the mark stands on any ground, a tile or none, and each G
    carries its own cuts (motion.py moves them apart)."""
    n = next(_ids)
    ro, th = R + T / 2, math.degrees(math.asin(WEDGE / R))
    def arc(a0, a1):   # a clockwise piece of the ring's centre line
        x0, y0, x1, y1 = (R * math.cos(math.radians(a0)), R * math.sin(math.radians(a0)),
                          R * math.cos(math.radians(a1)), R * math.sin(math.radians(a1)))
        return f'M{x0:.2f} {y0:.2f}A{R} {R} 0 {1 if (a1 - a0) % 360 > 180 else 0} 1 {x1:.2f} {y1:.2f}'
    xo = math.sqrt(ro ** 2 - WEDGE ** 2)
    upper = f'M{ro:.2f} 0L{-REACH * R:.2f} 0L{xo:.2f} {WEDGE}Z'      # the upper G's crossbar, from the right
    lower = f'M{-ro:.2f} 0L{REACH * R:.2f} 0L{-xo:.2f} {-WEDGE}Z'    # the lower G's, from the left
    cut = lambda d: f'<path d="{d}" fill="#000" stroke="#000" stroke-width="{2 * GAP}" stroke-linejoin="round"/>'
    def masked(i, *cuts):
        return (f'<mask id="gg{n}{i}" maskUnits="userSpaceOnUse" x="-48" y="-48" width="96" height="96">'
                f'<path d="M-48 -48h96v96h-96z" fill="#fff"/>{"".join(cut(c) for c in cuts)}</mask>')
    turn = f'transform="translate({BELL[0]} {BELL[1]}) rotate({TURN})"'
    ring = f'fill="none" stroke-width="{T}"'
    low = (f'<g {turn}>{masked("r", upper, lower)}{masked("w", upper)}'
           f'<path d="{arc(6, 180 + th)}" {ring} stroke="{bottom}" mask="url(#gg{n}r)"/>'
           f'<path d="{lower}" fill="{bottom}" mask="url(#gg{n}w)"/></g>')
    up = (f'<g {turn}><path d="{arc(186, 360 + th)}" {ring} stroke="{top}" mask="url(#gg{n}r)"/>'
          f'<path d="{upper}" fill="{top}"/></g>')
    lx, rx, ty, foot = BELL[0] - 17, BELL[0] + 17, BELL[1] - R - 22, BELL[1] - R + 4
    handle = (f'<path d="M{lx} {foot}C{lx - 6} {ty + 14} {lx - 5} {ty} {lx + 11} {ty}H{rx - 11}C{rx + 5} {ty} {rx + 6} {ty + 14} {rx} {foot}" '
              f'stroke="{top}" stroke-width="10.5" fill="none" stroke-linecap="round"/>')
    return low, handle, up

def mark(top, bottom):
    return "".join(mark_parts(top, bottom))

def tile(bg=COBALT, top=CORAL, bottom=WHITE, rx=22):
    return f'<rect width="96" height="96" rx="{rx}" fill="{bg}"/>{mark(top, bottom)}'

def svg(w, h, body, vb=None):
    vb = vb or f"0 0 {w} {h}"
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w}" height="{h}" role="img" aria-label="gmygym">{body}</svg>\n'

NAME = G["bold:gmygym"]
TOP, FOOT = -NAME["bounds"][1], NAME["bounds"][3]      # how far the letters reach above and below the baseline

def word(x, base, size, fg, gmy, domain=None):
    """gmygym set at `size` px with its baseline at `base`, "gmy" in its own colour. Returns (svg, end x)."""
    k = size / 1000
    parts, cx = [], 0
    for key, col in (("bold:gmy", gmy), ("bold:gym", fg)):
        parts.append(f'<path transform="translate({cx} 0)" d="{G[key]["d"]}" fill="{col}"/>')
        cx += G[key]["adv"] - 10
    cx += 10
    if domain:
        parts.append(f'<path transform="translate({cx + 8} 0)" d="{G["light:.com"]["d"]}" fill="{domain}"/>')
        cx += 8 + G["light:.com"]["adv"]
    return f'<g transform="translate({x} {base}) scale({k})">{"".join(parts)}</g>', x + cx * k

def wordmark(fg, gmy, domain=None, size=62):
    k = size / 1000
    body, end = word(-2, 2 + TOP * k, size, fg, gmy, domain)
    return svg(round(end + 1), math.ceil(4 + (TOP + FOOT) * k), body)

def lockup(fg, gmy, domain=None, size=70):
    # no capitals or tall letters in the name: its x-height and tails are centred on the tile
    body, end = word(118, 48 + (TOP - FOOT) / 2 * size / 1000, size, fg, gmy, domain)
    return svg(round(end + 2), 96, tile() + body)

def og():
    body, end = word(0, 0, 160, WHITE, CORAL)
    tag = G["light:See the muscle. Do the rep."]
    return svg(1200, 630,
        f'<rect width="1200" height="630" fill="{INK}"/>'
        f'<g transform="translate(96 120) scale(1.5)">{tile()}</g>'
        f'<g transform="translate(92 420)">{body}</g>'
        f'<g transform="translate(96 535) scale(0.046)"><path d="{tag["d"]}" fill="{SLATE_DARK}"/></g>'
        f'<g transform="translate(690 -60) scale(7.4)" opacity="0.07">{mark(WHITE, WHITE)}</g>')

FILES = {
    "logo/app-icon.svg": svg(96, 96, tile()),
    "logo/app-icon-maskable.svg": svg(96, 96, f'<rect width="96" height="96" fill="{COBALT}"/><g transform="translate(14.4 14.4) scale(0.7)">{mark(CORAL, WHITE)}</g>'),
    "logo/favicon.svg": svg(96, 96, tile()),
    "logo/mark-color.svg": svg(96, 96, mark(CORAL, COBALT)),
    "logo/mark-ink.svg": svg(96, 96, mark(INK, INK)),
    "logo/mark-white.svg": svg(96, 96, mark(WHITE, WHITE)),
    "logo/wordmark-on-light.svg": wordmark(INK, CORAL_DEEP),
    "logo/wordmark-on-dark.svg": wordmark(WHITE, CORAL),
    "logo/lockup-on-light.svg": lockup(INK, CORAL_DEEP),
    "logo/lockup-on-dark.svg": lockup(WHITE, CORAL),
    "logo/lockup-domain-on-light.svg": lockup(INK, CORAL_DEEP, SLATE),
    "logo/lockup-domain-on-dark.svg": lockup(WHITE, CORAL, SLATE_DARK),
    "logo/og-image.svg": og(),
    "motion/press.svg": motion.lift(*mark_parts(CORAL, "currentColor")),
    **motion.FILES,   # the loading animations (motion.py)
}
PNGS = {  # output: (source, pixel width)
    "png/icon-512.png": ("logo/app-icon.svg", 512), "png/icon-192.png": ("logo/app-icon.svg", 192),
    "png/icon-maskable-512.png": ("logo/app-icon-maskable.svg", 512),
    "png/apple-touch-icon.png": ("logo/app-icon-maskable.svg", 180),
    "png/favicon-32.png": ("logo/favicon.svg", 32),
    "png/og-image.png": ("logo/og-image.svg", 1200),
    "png/lockup-on-light.png": ("logo/lockup-on-light.svg", 1200),
    "png/lockup-on-dark.png": ("logo/lockup-on-dark.svg", 1200),
}

def main():
    for rel, content in FILES.items():
        (OUT / rel).parent.mkdir(exist_ok=True)
        (OUT / rel).write_text(content)
    try:
        import resvg_py
        for rel, (src, width) in PNGS.items():
            (OUT / rel).parent.mkdir(exist_ok=True)
            (OUT / rel).write_bytes(bytes(resvg_py.svg_to_bytes(svg_path=str(OUT / src), width=width)))
    except ImportError:
        print("resvg-py not installed: skipped PNG export")
    tpl = HERE / "brand-board.template.html"
    if tpl.exists():
        def inline(m):   # {{svg:mark-color}} is logo/mark-color.svg, {{svg:motion/squat}} is motion/squat.svg
            name = m.group(1)
            s = FILES[f"{name}.svg" if "/" in name else f"logo/{name}.svg"].strip()
            return re.sub(r' width="[\d.]+" height="[\d.]+"', "", s, count=1)
        (OUT / "brand-board.html").write_text(re.sub(r"\{\{svg:([\w/-]+)\}\}", inline, tpl.read_text()))
    print(f"wrote {len(FILES)} svg files")

if __name__ == "__main__":
    main()
