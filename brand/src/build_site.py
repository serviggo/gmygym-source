"""Builds the public pages: site/brand/ (brand guide) and site/marketing/ (the marketing kit:
screenshots, logos and gallery images, with downloads). Until November 2026 the kit was the press
kit at /press, which now only sends visitors on.

Run build_brand.py first. Needs `pip install fonttools resvg-py`
(`uv run --with fonttools --with resvg-py python brand/src/build_site.py`).

site/ is what gmygym.com/marketing and /brand serve, as it is on disk (the Cloudflare tunnel sends
those paths to a static server on it): building it publishes it. To look first, SITE_OUT=<dir>
builds the same pages somewhere else: `scripts/afitapp/dev.sh site` builds site-dev/, which
dev.gmygym.com serves (docker-compose.dev.yml mounts it into the dev web server). PRESS_SLUG=<name>
puts the kit under another address.

The screenshots (the iPhone app, its widgets, the Apple Watch app) come from brand/press/shots/,
taken on the build Mac by scripts/ios/mac-press-shots.sh. Without that folder the press kit has
the logos and gallery cards only.
"""
import base64, os, pathlib, re, struct, zipfile, shutil
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import resvg_py
import build_brand as B

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SITE = pathlib.Path(os.environ["SITE_OUT"]).resolve() if os.environ.get("SITE_OUT") else ROOT / "site"
SLUG = re.sub(r"[^a-z0-9-]", "", os.environ.get("PRESS_SLUG", "marketing").lower()) or "marketing"
BASE = "/" + SLUG                      # where the kit is served
KIT = "Press kit" if SLUG == "press" else "Marketing kit"
PRESS = SITE / SLUG
SHOTS = ROOT / "brand" / "press" / "shots"

# What the press page shows of the screenshots, in this order: (file in brand/press/shots/<kind>/, caption).
IPHONE = [("home", "Home: today's workout, the week, weight and streak"),
          ("train-pick", "Train today: pick the muscles, the place and how hard"),
          ("train-plan", "A session with sets, reps and weights chosen for you"),
          ("exercise", "Every exercise in 3D, with a starting weight worked out for you"),
          ("workout", "A workout in progress"),
          ("stats", "Progress, streaks and activity"),
          ("nutrition", "Water, calories and macros for the day"),
          ("plan", "The week's plan")]
WIDGETS = [("small-plan-dark", "Today's workout"), ("small-running-dark", "A workout running"),
           ("medium-dark", "Today and the week"), ("large-dark", "Today's exercises"),
           ("drinks-small-dark", "Water and caffeine"), ("drinks-medium-dark", "Water and drinks, one tap to log"),
           ("live-lock-dark", "Live Activity: the set to do"), ("live-lock-resting-dark", "Live Activity: the rest countdown"),
           ("lock-rect-dark", "Lock Screen: today"), ("lock-circle-dark", "Lock Screen: the streak"),
           ("small-plan-light", "Today's workout, light"), ("medium-light", "Today and the week, light"),
           ("large-light", "Today's exercises, light"), ("drinks-small-light", "Water and caffeine, light")]
WATCH = [("1-start", "Ready to start"), ("2-set", "The set to do, with the eye that shows the exercise"),
         ("3-animation", "The exercise in 3D, on the wrist"), ("4-edit-weight", "Changing the weight"),
         ("5-rest", "The rest countdown"), ("6-superset", "A superset"), ("7-weigh-in", "The weigh-in"), ("8-summary", "The summary")]
_fonts = {}

def text(s, x, y, size, fill, wght=800, wdth=112, anchor="start"):
    """Outlined Archivo text, so the PNGs need no installed font."""
    if (wght, wdth) not in _fonts:
        f = instantiateVariableFont(TTFont(HERE / "fonts/Archivo.ttf"), {"wdth": wdth, "wght": wght})
        _fonts[(wght, wdth)] = (f.getGlyphSet(), f.getBestCmap(), f["hmtx"])
    gs, cmap, hmtx = _fonts[(wght, wdth)]
    pen, cx = SVGPathPen(gs), 0
    for ch in s:
        g = cmap[ord(ch)]
        gs[g].draw(TransformPen(pen, (1, 0, 0, -1, cx, 0)))
        cx += hmtx[g][0]
    k = size / 1000
    if anchor == "middle": x -= cx * k / 2
    if anchor == "end": x -= cx * k
    return f'<path transform="translate({x:.1f} {y}) scale({k})" d="{pen.getCommands()}" fill="{fill}"/>'

def lockup_at(x, y, scale):
    body, _ = B.word(118, 48 + (B.TOP - B.FOOT) / 2 * 0.07, 70, B.WHITE, B.CORAL)
    return f'<g transform="translate({x} {y}) scale({scale})">{B.tile()}{body}</g>'

def card_hero():
    word, _ = B.word(0, 0, 150, B.WHITE, B.CORAL)
    return (f'<g transform="translate(96 120) scale(1.5)">{B.tile()}</g><g transform="translate(92 410)">{word}</g>'
            + text("See the muscle. Do the rep.", 96, 500, 46, B.SLATE_DARK, 400)
            + f'<g transform="translate(700 -40) scale(7.4)" opacity="0.07">{B.mark(B.WHITE, B.WHITE)}</g>')

def card_scale():
    rows = [("Primary mover", "Quadriceps", "#FF6A52", 620), ("Secondary", "Glutes, adductors", "#FFA898", 470),
            ("Stabiliser", "Spinal erectors", "#FFD3CA", 330), ("At rest", "Everything else", "#3A4380", 200)]
    out = lockup_at(96, 64, 0.62) + text("Coral marks what is working.", 96, 210, 58, B.WHITE) \
        + text("Barbell back squat", 96, 262, 28, B.SLATE_DARK, 400)
    for i, (role, muscle, col, w) in enumerate(rows):
        y = 318 + i * 68
        out += f'<rect x="96" y="{y}" width="{w}" height="46" rx="23" fill="{col}"/>'
        out += text(role, 96 + w + 22, y + 21, 24, B.WHITE, 700) + text(muscle, 96 + w + 22, y + 44, 19, B.SLATE_DARK, 400)
    return out

def card_workout():
    out = lockup_at(96, 64, 0.62) + text("Every set,", 96, 250, 68, B.WHITE) + text("counted.", 96, 324, 68, B.WHITE) \
        + text("Plan it. Lift it.", 96, 392, 30, B.SLATE_DARK, 400) + text("See what it trained.", 96, 432, 30, B.SLATE_DARK, 400)
    x, y = 660, 110
    out += f'<rect x="{x}" y="{y}" width="444" height="408" rx="30" fill="#171D42" stroke="#2C3466" stroke-width="2"/>'
    out += text("Barbell back squat", x + 30, y + 64, 30, B.WHITE) + text("82.5 kg", x + 30, y + 102, 22, B.SLATE_DARK, 500)
    cx = x + 30
    for name, col, w in (("Quadriceps", "#FF6A52", 142), ("Glutes", "#FFA898", 102), ("Erectors", "#FFD3CA", 116)):
        out += f'<rect x="{cx}" y="{y+128}" width="{w}" height="36" rx="18" fill="#232A58"/><circle cx="{cx+19}" cy="{y+146}" r="6" fill="{col}"/>'
        out += text(name, cx + 33, y + 152, 17, B.WHITE, 600)
        cx += w + 10
    for i, (lab, val, fill, stroke) in enumerate((("SET 1", "8", "#1E2760", ""), ("SET 2", "8", "#1E2760", ""),
                                                  ("SET 3", "5/8", "#4A2230", B.CORAL), ("SET 4", "8", "#232A58", ""))):
        sx = x + 30 + i * 98
        st = f' stroke="{stroke}" stroke-width="3"' if stroke else ""
        out += f'<rect x="{sx}" y="{y+192}" width="88" height="84" rx="14" fill="{fill}"{st}/>'
        out += text(lab, sx + 44, y + 222, 13, B.SLATE_DARK, 600, anchor="middle") + text(val, sx + 44, y + 258, 26, B.WHITE, 700, anchor="middle")
    out += f'<rect x="{x+30}" y="{y+308}" width="384" height="64" rx="18" fill="{B.COBALT}"/>' + text("Log set", x + 222, y + 349, 24, B.WHITE, 700, anchor="middle")
    return out

CARDS = [("Hero: the logo and the tagline", card_hero),
         ("Anatomy: the muscle activation scale on a squat", card_scale),
         ("Tracking: a workout card with sets and muscles", card_workout)]

def png(svg_text, path, width):
    path.write_bytes(bytes(resvg_py.svg_to_bytes(svg_string=svg_text, width=width)))

def frame(body, w, h):
    """Places a 1200 x 628 design centred on a w x h ink ground."""
    s = min(w / 1200, h / 628)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><rect width="{w}" height="{h}" fill="{B.INK}"/>'
            f'<g transform="translate({(w-1200*s)/2:.1f} {(h-628*s)/2:.1f}) scale({s:.4f})">{body}</g></svg>')

def png_dims(path):
    with open(path, "rb") as f: head = f.read(24)
    return struct.unpack(">II", head[16:24])

def thumb(src, dst, width):
    """A smaller copy of a PNG for the page (resvg draws it; no image library needed)."""
    w, h = png_dims(src)
    data = base64.b64encode(src.read_bytes()).decode()
    png(f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
        f'<image xlink:href="data:image/png;base64,{data}" href="data:image/png;base64,{data}" width="{w}" height="{h}"/></svg>', dst, min(width, w))

def shots(kind, picks, prefix, width):
    """Copies the picked screenshots of one kind into the press folder, with a small copy each. -> [(name, caption, w, h)]"""
    out = []
    for i, (stem, what) in enumerate(picks, 1):
        src = SHOTS / kind / f"{stem}.png"
        if not src.exists(): continue
        name = f"{prefix}-{re.sub(r'^[0-9]+-', '', stem)}.png" if kind != "iphone" else f"{prefix}-{i}-{stem}.png"
        shutil.copy(src, PRESS / name)
        thumb(src, PRESS / f"t-{name}", width)
        out.append((name, what) + png_dims(src))
    return out

def shot(name, what, w, h):
    tw, th = png_dims(PRESS / f"t-{name}")
    return (f'<li><a href="{BASE}/{name}"><img src="{BASE}/t-{name}" width="{tw}" height="{th}" alt="{what}" loading="lazy"></a>'
            f'<span>{what}</span><small>{w} × {h} px · {size_of(PRESS / name)}</small><a class="dl" href="{BASE}/{name}" download>Download</a></li>')

def size_of(p):
    n = p.stat().st_size
    return f"{n/1024:.0f} KB" if n < 1024 * 1024 else f"{n/1048576:.1f} MB"

def item(name, what, dims):
    return (f'<li><a class="thumb" href="{BASE}/{name}"><img src="{BASE}/{name}" alt="{what}" loading="lazy"></a>'
            f'<div><b>{name}</b><span>{what}</span><small>{dims} · {size_of(PRESS / name)}</small></div>'
            f'<a class="dl" href="{BASE}/{name}" download>Download</a></li>')

def main():
    PRESS.mkdir(parents=True, exist_ok=True); (SITE / "brand").mkdir(exist_ok=True)
    for old in PRESS.glob("afitapp-*"): old.unlink()   # the press kit from before the rename to gmygym
    for old in list(PRESS.glob("iphone-*")) + list(PRESS.glob("widget-*")) + list(PRESS.glob("watch-*")) + list(PRESS.glob("t-*")): old.unlink()
    phone, widgets, watch = shots("iphone", IPHONE, "iphone", 440), shots("widgets", WIDGETS, "widget", 360), shots("watch", WATCH, "watch", 240)
    square = B.svg(96, 96, f'<rect width="96" height="96" fill="{B.COBALT}"/><g transform="translate(12 12) scale(0.75)">{B.mark(B.CORAL, B.WHITE)}</g>')
    logos = [("logo-250.png", "Square logo", 250), ("logo-512.png", "Square logo, large", 512), ("ph-thumbnail-240.png", "Product Hunt thumbnail (the logo)", 240)]
    for name, _, w in logos: png(square, PRESS / name, w)
    for rel in ("lockup-on-light", "lockup-on-dark", "lockup-domain-on-light", "lockup-domain-on-dark", "app-icon", "mark-color", "mark-white", "mark-ink"):
        shutil.copy(B.OUT / "logo" / f"{rel}.svg", PRESS / f"gmygym-{rel}.svg")
    gal, ph = [], []
    for i, (what, fn) in enumerate(CARDS, 1):
        body = fn()
        png(frame(body, 1200, 628), PRESS / f"gallery-{i}.png", 1200); gal.append((f"gallery-{i}.png", what))
        png(frame(body, 1270, 760), PRESS / f"ph-gallery-{i}.png", 1270); ph.append((f"ph-gallery-{i}.png", what))
    for z in PRESS.glob("gmygym-*-kit.zip"): z.unlink()
    kit = f"gmygym-{SLUG}-kit"
    zpath = PRESS / f"{kit}.zip"
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(PRESS.iterdir()):
            if f.suffix in (".png", ".svg") and not f.name.startswith("t-"): z.write(f, f"{kit}/{f.name}")
        # Every widget picture there is (each size, light and dark), not only the ones on the page.
        for f in sorted((SHOTS / "widgets").glob("*.png")) if SHOTS.exists() else []: z.write(f, f"{kit}/all-widgets/{f.name}")
    svgs = [("gmygym-lockup-on-light.svg", "Logo for light backgrounds"), ("gmygym-lockup-on-dark.svg", "Logo for dark backgrounds"),
            ("gmygym-lockup-domain-on-light.svg", "Logo with .com, light backgrounds"), ("gmygym-lockup-domain-on-dark.svg", "Logo with .com, dark backgrounds"),
            ("gmygym-app-icon.svg", "App icon"), ("gmygym-mark-color.svg", "The kettlebell without its tile")]
    html = (HERE / "press.template.html").read_text()
    fills = {
        "base": BASE, "kit": KIT, "zipname": zpath.name,
        "zip": size_of(zpath),
        "logos": "".join(item(n, w, f"{px} × {px} px") for n, w, px in logos[:2]),
        "vectors": "".join(item(n, w, "SVG, any size") for n, w in svgs),
        "gallery": "".join(item(n, w, "1200 × 628 px") for n, w in gal),
        "ph": item(*logos[2][:2], "240 × 240 px") + "".join(item(n, w, "1270 × 760 px") for n, w in ph),
        "iphone": "".join(shot(*s) for s in phone), "widgets": "".join(shot(*s) for s in widgets), "watch": "".join(shot(*s) for s in watch),
    }
    # A section whose pictures have not been taken yet is left out whole.
    html = re.sub(r"<!--if (\w+)-->(.*?)<!--end-->", lambda m: m.group(2) if fills.get(m.group(1)) else "", html, flags=re.S)
    (PRESS / "index.html").write_text(re.sub(r"\{\{(\w+)\}\}", lambda m: fills[m.group(1)], html))
    # The kit's old address: its files go, and a page that sends a visitor on stays.
    old = SITE / "press"
    if SLUG != "press" and (old.exists() or SITE == ROOT / "site"):
        if old.exists(): shutil.rmtree(old)
        old.mkdir()
        (old / "index.html").write_text(
            '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>' + KIT + ' · gmygym</title>\n'
            f'<meta http-equiv="refresh" content="0; url={BASE}/">\n<link rel="canonical" href="https://gmygym.com{BASE}/">\n</head>\n'
            f'<body>\n<p>The press kit is now the <a href="{BASE}/">{KIT.lower()}</a>.</p>\n</body>\n</html>\n')
    board = (B.OUT / "brand-board.html").read_text()
    board = board.replace("<title>gmygym Brand Board</title>", "").replace('<meta name="claude:viewport-fit-sides" content="cover">', "")
    board = board.replace("</div>\n</section>\n</div>", '</div>\n</section>\n<p class="note">Logo files, screenshots and ad images are in the <a href="' + BASE + '" style="color:var(--brand)">' + KIT.lower() + '</a>.</p>\n</div>')
    (SITE / "brand" / "index.html").write_text(
        '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '<title>Brand guide · gmygym</title>\n<meta name="description" content="Logo, colours, type and voice for gmygym.">\n'
        '<link rel="icon" href="' + BASE + '/gmygym-app-icon.svg" type="image/svg+xml">\n</head>\n<body style="margin:0">\n' + board + "\n</body>\n</html>\n")
    print("site built:", sorted(p.name for p in PRESS.iterdir()))

if __name__ == "__main__":
    main()
