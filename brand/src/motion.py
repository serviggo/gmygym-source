"""gmygym's loading animations, built from the mark's own parts. build_brand.py writes them to
../motion/*.svg and inlines them into the brand board.

Each file is an animated SVG with its CSS inside and no script, so it runs inline, in an <img>
and before an app has loaded. The figures are posed with two-bone IK and baked into keyframes:
every limb is a rigid line (0,0)-(length,0) moved by translate and rotate, sampled densely enough
that the joints stay together between keyframes. The figure takes the text colour
(currentColor); coral is the bar, the plates and the working muscle; --ground, the colour behind,
cuts the gaps where one part passes in front of another. With reduced motion turned on, each
holds a still pose (the `transform` attributes) instead.
"""
import math

CORAL = "#FF6A52"
GROUND = "var(--ground,#2F4BFF)"

def io(t): return 2 * t * t if t < .5 else 1 - (-2 * t + 2) ** 2 / 2
def out(t): return 1 - (1 - t) ** 3
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def lerp(a, b, t): return a + (b - a) * t

def num(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("", "-0") else s

def rep(x, seg):
    """One rep: [to the worked position, hold, back, hold] in seconds. 0 is rest, 1 is worked."""
    a, b, c, d = seg
    x %= a + b + c + d
    if x < a: return io(x / a)
    x -= a
    if x < b: return 1.0
    x -= b
    if x < c: return 1 - io(x / c)
    return 0.0

def rep_times(seg, n=10, start=0.0):
    a, b, c, _ = seg
    return ([start + a * i / n for i in range(n + 1)] +
            [start + a + b + c * i / n for i in range(n + 1)])

def ik(root, end, l1, l2, side):
    """The joint between a fixed root and an end, bent to one side (+1 or -1)."""
    dx, dy = end[0] - root[0], end[1] - root[1]
    full = math.hypot(dx, dy) or 1.0
    d = min(full, l1 + l2 - 1e-3)
    ux, uy = dx / full, dy / full
    x = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(0.0, l1 * l1 - x * x))
    return (root[0] + ux * x - side * uy * h, root[1] + uy * x + side * ux * h)

def bone(a, b):
    """Carries the line (0,0)-(length,0) onto a-b."""
    return {"x": a[0], "y": a[1], "a": math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))}

def at(p): return {"x": p[0], "y": p[1]}

def _transform(d, css):
    if "x" not in d and "sx" not in d: return None
    parts = []
    if "x" in d: parts.append(f"translate({num(d['x'])}px,{num(d['y'])}px)" if css else f"translate({num(d['x'])} {num(d['y'])})")
    if "a" in d: parts.append(f"rotate({num(d['a'])}deg)" if css else f"rotate({num(d['a'])})")
    if "sx" in d:
        ox = num(d["ox"])
        parts.append(f"translate({ox}px,0px) scaleX({num(d['sx'])}) translate(-{ox}px,0px)" if css
                     else f"translate({ox} 0) scale({num(d['sx'])} 1) translate(-{ox} 0)")
    return " ".join(parts)

def _props(d):
    out_ = {}
    t = _transform(d, True)
    if t: out_["transform"] = t
    if "o" in d: out_["opacity"] = num(d["o"])
    if "dash" in d: out_["stroke-dashoffset"] = num(d["dash"])
    return out_

def _attrs(d):
    s = ""
    t = _transform(d, False)
    if t: s += f' transform="{t}"'
    if "o" in d: s += f' opacity="{num(d["o"])}"'
    if "dash" in d: s += f' stroke-dashoffset="{num(d["dash"])}"'
    return s

def animated(name, label, vb, period, times, pose, body, rest=0.0, color="#FFFFFF"):
    """Samples pose(t) at `times` into one keyframes rule per moving part.

    body is the drawing, in order, with {cls} placeholders where a moving part's class and rest
    attributes go, e.g. '<line {bd} x2="112"/>'."""
    times = sorted({round(t, 4) for t in times if 0 <= t <= period} | {0.0, period})
    frames, last = {}, {}
    for t in times:
        for cls, d in pose(t).items():
            if "a" in d and cls in last:   # keep rotations continuous, never the long way round
                while d["a"] - last[cls] > 180: d["a"] -= 360
                while d["a"] - last[cls] < -180: d["a"] += 360
            if "a" in d: last[cls] = d["a"]
            frames.setdefault(cls, []).append((t / period * 100, _props(d)))
    css = []
    for cls, fr in frames.items():
        keep = [k for k in range(len(fr))   # drop a keyframe that only repeats both neighbours
                if k in (0, len(fr) - 1) or not (fr[k][1] == fr[k - 1][1] == fr[k + 1][1])]
        steps = "".join(f"{num(fr[k][0])}%{{{';'.join(f'{p}:{v}' for p, v in fr[k][1].items())}}}" for k in keep)
        css.append(f".{name} .{cls}{{animation:{name}-{cls} {num(period)}s linear infinite}}"
                   f"@keyframes {name}-{cls}{{{steps}}}")
    css.append(f"@media (prefers-reduced-motion:reduce){{.{name} *{{animation:none!important}}}}")
    rest_pose = pose(rest)
    fills = {cls: f'class="{cls}"{_attrs(rest_pose[cls])}' for cls in frames}
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="200" height="200" class="{name}" '
            f'color="{color}" role="img" aria-label="{label}"><style>{"".join(css)}</style>'
            f'{body.format(**fills)}</svg>\n')

FIG = 'stroke="currentColor" stroke-linecap="round" fill="none"'
ACC = f'stroke="{CORAL}" stroke-linecap="round" fill="none"'
FLOOR = 'stroke="currentColor" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"'

def lift(low, handle, up):
    """The kettlebell lifts: the two G's slide together along the bolt, then the kettlebell does three
    reps. low, handle, up: the mark's pieces (build_brand.py mark_parts)."""
    R = [0.4, 0.15, 0.55, 0.2]
    def pose(x):
        come = out(clamp(x / .45))
        lift = rep(x - 1.0, R) if 1.0 <= x < 4.9 else 0.0
        return {"gb": {"x": 12 * (1 - come), "y": 9 * (1 - come), "o": come},
                "ga": {"x": -12 * (1 - come), "y": -9 * (1 - come), "o": come},
                "lift": {"x": 0, "y": -12 * lift},
                "root": {"o": 1 - io(clamp((x - 5.2) / .35))}}
    times = [i * .05 for i in range(11)] + [5.2 + i * .05 for i in range(8)] + [4.9]
    for k in range(3): times += rep_times(R, 8, 1.0 + 1.3 * k)
    body = f'<g {{root}}><g {{lift}}><g {{gb}}>{low}</g><g {{ga}}>{handle}{up}</g></g></g>'
    # the pieces are plain SVG, with no braces of their own, so format() only fills the four classes
    return animated("afm-press", "gmygym kettlebell lifting", "0 0 96 96", 5.6, times, pose, body, rest=1.0)

def pushup():
    """Push-ups. The arms are coral: they do the work."""
    toes, S, hand, seg = (36, 141), 112, (138, 142), [0.55, 0.1, 0.45, 0.3]
    def pose(t):
        p = rep(t, seg)
        a = math.asin(lerp(50, 16, p) / S)
        dr, up = (math.cos(a), -math.sin(a)), (-math.sin(a), -math.cos(a))
        sh = (toes[0] + S * dr[0], toes[1] + S * dr[1])
        el = ik(hand, sh, 26, 26, -1)
        return {"bd": bone(toes, sh), "fa": bone(hand, el), "ua": bone(el, sh),
                "hd": at((sh[0] + dr[0] * 16 + up[0] * 3, sh[1] + dr[1] * 16 + up[1] * 3))}
    body = (f'<line x1="22" y1="151" x2="178" y2="151" {FLOOR}/>'
            f'<line {{bd}} x2="112" {FIG} stroke-width="14"/>'
            f'<g {ACC} stroke-width="10"><line {{fa}} x2="26"/><line {{ua}} x2="26"/></g>'
            f'<circle {{hd}} r="10.5" fill="currentColor"/>')
    return animated("afm-pushup", "Figure doing push-ups", "0 12 200 200", sum(seg), rep_times(seg), pose, body)

def squat():
    """Back squat. Coral quads and plate; the plate stays over the middle of the foot."""
    ank, seg = (100, 166), [0.8, 0.1, 0.7, 0.35]
    def pose(t):
        p = rep(t, seg)
        hip = (lerp(98, 70, p), lerp(86, 124, p))
        knee = ik(ank, hip, 40, 42, 1)
        lean = math.asin(clamp((101 - hip[0]) / 46, -1, 1))
        dr = (math.sin(lean), -math.cos(lean))
        back = (dr[1], -dr[0])
        sh = (hip[0] + 46 * dr[0], hip[1] + 46 * dr[1])
        bar = (sh[0] - dr[0] * 2 + back[0] * 6, sh[1] - dr[1] * 2 + back[1] * 6)
        hand = (bar[0] + 2, bar[1] + 3)
        el = ik(sh, hand, 16, 15, -1)
        return {"sn": bone(ank, knee), "th": bone(knee, hip), "to": bone(hip, sh),
                "ua": bone(sh, el), "fa": bone(el, hand), "pl": at(bar),
                "hd": at((sh[0] + dr[0] * 15 + 4, sh[1] + dr[1] * 15))}
    body = (f'<line x1="40" y1="177" x2="160" y2="177" {FLOOR}/>'
            f'<line {{sn}} x2="40" {FIG} stroke-width="12"/>'
            f'<line x1="96" y1="168" x2="116" y2="168" {FIG} stroke-width="9"/>'
            f'<line {{to}} x2="46" {FIG} stroke-width="16"/>'
            f'<line {{th}} x2="42" {ACC} stroke-width="12"/>'
            f'<g {FIG} stroke-width="9"><line {{ua}} x2="16"/><line {{fa}} x2="15"/></g>'
            f'<g {{pl}}><circle r="19" fill="{CORAL}" style="stroke:{GROUND}" stroke-width="3.5"/>'
            f'<circle r="4" style="fill:{GROUND}"/></g>'
            f'<circle {{hd}} r="10.5" fill="currentColor" style="stroke:{GROUND}" stroke-width="3.5"/>')
    return animated("afm-squat", "Figure doing back squats", "0 -2 200 200", sum(seg), rep_times(seg), pose, body)

def pullup():
    """Pull-ups on the mark's own barbell. Coral arms."""
    hL, hR, seg = (66, 40), (134, 40), [0.5, 0.2, 0.7, 0.25]
    def pose(t):
        sy = lerp(86, 48, rep(t, seg))
        sL, sR = (84, sy), (116, sy)
        eL, eR = ik(hL, sL, 25, 25, 1), ik(hR, sR, 25, 25, -1)
        return {"bo": at((0, sy)), "lf": bone(hL, eL), "lu": bone(eL, sL), "rf": bone(hR, eR), "ru": bone(eR, sR)}
    body = (f'<g {FIG}><line x1="30" y1="40" x2="170" y2="40" stroke-width="7"/>'
            f'<line x1="25" y1="29" x2="25" y2="51" stroke-width="10"/><line x1="175" y1="29" x2="175" y2="51" stroke-width="10"/></g>'
            f'<g {{bo}}><g {FIG}><line x1="100" y1="4" x2="100" y2="34" stroke-width="22"/>'
            f'<line x1="94" y1="36" x2="95" y2="76" stroke-width="10"/><line x1="106" y1="36" x2="105" y2="76" stroke-width="10"/>'
            f'<line x1="84" y1="0" x2="116" y2="0" stroke-width="10"/></g><circle cx="100" cy="-19" r="11" fill="currentColor"/></g>'
            f'<g {ACC} stroke-width="9"><line {{lf}} x2="25"/><line {{lu}} x2="25"/><line {{rf}} x2="25"/><line {{ru}} x2="25"/></g>')
    return animated("afm-pullup", "Figure doing pull-ups on the afitapp bar", "0 -6 200 200", sum(seg), rep_times(seg), pose, body)

def plates():
    """Loading the bar: a pair of plates per quarter, then one lift. In the app each pair is a real quarter."""
    land = [.5 + .9 * i for i in range(4)]
    L = [.35, .1, .4, .05]
    sizes = [(11, 74), (11, 74), (9, 58), (7, 44)]
    def pose(x):
        off = io(clamp((x - 5.0) / .45))
        d = {}
        for i, t0 in enumerate(land):
            s = out(clamp((x - t0) / .28))
            dx = 70 * (1 - s) + 70 * off
            d[f"p{i}l"] = {"x": -dx, "y": 0, "o": s * (1 - off)}
            d[f"p{i}r"] = {"x": dx, "y": 0, "o": s * (1 - off)}
        d["g"] = {"x": 0, "y": -24 * (rep(x - 3.8, L) if 3.8 <= x < 4.7 else 0)}
        return d
    times = [t0 + .28 * k / 6 for t0 in land for k in range(7)] + rep_times(L, 6, 3.8) + [5.0 + .45 * k / 6 for k in range(7)]
    pl, off = "", 0
    for i, (w, h) in enumerate(sizes):
        pl += (f'<rect {{p{i}l}} x="{52 - off - w}" y="{96 - h / 2:g}" width="{w}" height="{h}" rx="3" fill="{CORAL}"/>'
               f'<rect {{p{i}r}} x="{148 + off}" y="{96 - h / 2:g}" width="{w}" height="{h}" rx="3" fill="{CORAL}"/>')
        off += w + 2
    body = (f'<g {{g}}><line x1="10" y1="96" x2="190" y2="96" {FIG} stroke-width="5"/>'
            f'<rect x="53" y="86" width="5" height="20" rx="2" fill="currentColor"/>'
            f'<rect x="142" y="86" width="5" height="20" rx="2" fill="currentColor"/>{pl}</g>')
    return animated("afm-plates", "Plates loading onto a barbell", "0 -4 200 200", 5.8, times, pose, body, rest=3.7)

def mini_reps():
    """Three tiny barbells doing reps in turn, for buttons and the coach's typing dots. 1em tall."""
    bell = ('<rect x="2.5" y="7" width="11" height="2" rx="1"/><rect x="1" y="4" width="3" height="8" rx="1.5"/>'
            '<rect x="12" y="4" width="3" height="8" rx="1.5"/>')
    gs = "".join(f'<g class="r{i}"><g transform="translate({i * 18} 0)">{bell}</g></g>' for i in range(3))
    css = (".afm-mini g[class]{animation:afm-mini 1.1s ease-in-out infinite}"
           ".afm-mini .r1{animation-delay:-.95s}.afm-mini .r2{animation-delay:-.8s}"
           "@keyframes afm-mini{0%,55%,100%{transform:translateY(1.5px)}25%{transform:translateY(-4.5px)}}"
           "@media (prefers-reduced-motion:reduce){.afm-mini g[class]{animation:none}}")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -4 52 22" width="52" height="22" class="afm-mini" '
            f'color="#2F4BFF" fill="currentColor" role="img" aria-label="Working"><style>{css}</style>{gs}</svg>\n')

FILES = {
    "motion/pushup.svg": pushup(),
    "motion/squat.svg": squat(),
    "motion/pullup.svg": pullup(),
    "motion/plates.svg": plates(),
    "motion/mini-reps.svg": mini_reps(),
}
