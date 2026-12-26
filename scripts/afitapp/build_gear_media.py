#!/usr/bin/env python3
"""Renders a picture of every piece of gear a gym can be ticked from (frontend/src/lib/gear.js).

Each picture is drawn from the 3D animation generator's own procedural model of the piece
(../3dAnimationGenerator/src/core/equipment.js), alone, three-quarter view, on a transparent
background, and written as

    catalogue/media-afitapp/gear/<name>-<hash>.webp     360 x 360, with alpha
    frontend/src/lib/gear-media-data.js                 gear id -> file name (generated)

<name> is the gear id with its spaces as dashes; a weight that comes in sizes also gets one picture
a size, "<name>@<kg>", all drawn at one scale so the 5 kg one is smaller than the 40 kg one.

The hash is of the piece's geometry, its colours, the camera and the renderer, so a model that
changed gets a new file name (the web server tells browsers to keep media for a month), the old
file is removed, and an unchanged one is skipped. These files are ours: nothing here reads or
copies the licensed media in catalogue/media/.

A band comes in strengths, and each maker sells them in colours of its own, so a gym says the
colour of each (frontend/src/lib/bands.js). A colour's picture, "<name>@<colour>", is the band's
own render with its rubber recoloured: it is the same band whatever it takes to stretch it, so
there is one model and no second render.

Run it with the generator's Python, which has Pillow and numpy:
    ../3dAnimationGenerator/.venv/bin/python scripts/afitapp/build_gear_media.py [--force] [--only dumbbell,tire] [--sheet out.png]

--tints makes only the colours of the bands, from the renders already in the folder. It needs
no generator, so it runs on a machine that has only this checkout and that Python:
    python scripts/afitapp/build_gear_media.py --tints [--force] [--sheet out.png]

--sheet also writes a contact sheet of every picture on a dark and on a light background
(out.png and out-light.png), for a look at the whole set.
"""
import hashlib, json, os, pathlib, re, shutil, subprocess, sys, tempfile

APP = pathlib.Path(__file__).resolve().parents[2]
GEN = pathlib.Path(os.environ.get("ANIM_GENERATOR", APP.parent / "3dAnimationGenerator"))
OUT = APP / "catalogue" / "media-afitapp" / "gear"
DATA_JS = APP / "frontend" / "src" / "lib" / "gear-media-data.js"
HELPER = pathlib.Path(__file__).with_name("gear_render.mjs")
SIDE, RENDER, QUALITY = 360, 1080, 82
# A faint light rim behind each piece: black rubber (a plate, a tyre, a dumbbell head) would
# otherwise disappear on the dark theme. On the light theme it reads as a soft edge.
RIM = {"color": (176, 180, 190), "grow": 5, "blur": 1.3, "alpha": 0.5, "v": 1}
CAMERA = [38, 20]

# gear id -> the generator's model of it: (type, params, extra). extra: rotation [x, y, z] in
# degrees for a piece you hold (so it stands the way it reads best), camera [azimuth, elevation]
# (0 = from the front, where the user stands), dofs for a machine's moving part.
GEAR = {
    # Free weights
    "dumbbell": ("dumbbell", {"kg": 15}, {"camera": [38, 18]}),
    "barbell": ("barbell", {"plates": 1, "length": 1.8}, {"camera": [50, 18]}),
    "olympic barbell": ("barbell", {"plates": 2, "length": 2.2}, {"camera": [50, 18]}),
    "ez barbell": ("ez_bar", {"plates": 1}, {"camera": [48, 24]}),
    "trap bar": ("trap_bar", {"plates": 1}, {"camera": [35, 38]}),
    "kettlebell": ("kettlebell", {"kg": 16}, {"camera": [25, 12]}),
    "weight plate": ("weight_plate", {"kg": 20}, {"camera": [62, 12]}),
    "weighted": ("weight_vest", {}, {"camera": [32, 14]}),
    "weight vest": ("weight_vest", {"size": 1.1}, {"camera": [28, 14]}),
    "dip belt": ("dip_belt", {"plates": 1}, {"camera": [30, 16]}),
    "ankle weight": ("ankle_weight", {}, {"camera": [30, 28]}),      # model: gear_extra.mjs
    "sandbag": ("sandbag", {}, {"camera": [35, 24]}),
    "landmine": ("landmine", {"plates": 1}, {"camera": [108, 14]}),
    "clubbell": ("clubbell", {}, {"rotation": [0, 0, 62], "camera": [10, 10]}),
    "macebell": ("macebell", {}, {"rotation": [0, 0, 50], "camera": [10, 10]}),
    # Benches and racks
    "flat bench": ("bench", {"incline": 0}, {"camera": [52, 22]}),
    "incline bench": ("bench", {"incline": 45}, {"camera": [60, 18]}),
    "decline bench": ("bench", {"incline": -15}, {"camera": [60, 18]}),
    "squat rack": ("squat_rack", {}, {"camera": [35, 16]}),
    "preacher bench": ("preacher_bench", {}, {"camera": [125, 20]}),
    "hyperextension bench": ("hyperextension_bench", {}, {"camera": [120, 18]}),
    "glute-ham raise machine": ("glute_ham_raise", {}, {"camera": [120, 20]}),
    # Bars and stations
    "pull-up bar": ("pull_up_bar", {}, {"camera": [35, 14]}),
    "dip bars": ("dip_bars", {}, {"camera": [40, 20]}),
    "captain's chair": ("captains_chair", {}, {"camera": [35, 14]}),
    "suspension trainer": ("suspension_trainer", {"height": 2.0, "distance": 0, "handle_height": 1.1}, {"camera": [18, 8]}),
    "gymnastic rings": ("gymnastic_rings", {"height": 2.2, "ring_height": 1.2, "width": 0.5}, {"camera": [22, 8]}),
    "plyo box": ("plyo_box", {}, {"camera": [38, 24]}),
    "rope": ("battle_rope", {"anchor_distance": 1.5}, {"camera": [150, 30]}),
    "push sled": ("sled", {"plates": 2}, {"camera": [40, 18]}),
    "assisted": ("assisted_machine", {}, {"camera": [140, 14]}),
    # Machines
    "cable": ("cable_machine", {"attachment": "handle", "pulley_height": 1.6}, {"camera": [130, 14]}),
    "cable crossover": ("cable_crossover", {"width": 2.0}, {"camera": [150, 14]}),
    "smith machine": ("smith_machine", {}, {"camera": [35, 14]}),
    "leverage machine": ("leverage_machine", {}, {"camera": [42, 16]}),
    "sled machine": ("leg_press", {}, {"camera": [125, 16]}),
    "hack squat machine": ("hack_squat", {}, {"camera": [50, 16]}),
    "lat pulldown machine": ("lat_pulldown", {}, {"camera": [125, 14]}),
    "seated row machine": ("seated_row", {}, {"camera": [125, 20]}),
    "chest press machine": ("chest_press", {}, {"camera": [40, 14]}),
    "shoulder press machine": ("shoulder_press", {}, {"camera": [40, 14]}),
    "pec deck machine": ("pec_deck", {}, {"camera": [40, 14]}),
    "leg press machine": ("leg_press", {}, {"camera": [55, 18]}),
    "leg extension machine": ("leg_extension", {}, {"camera": [50, 16]}),
    "leg curl machine": ("leg_curl", {}, {"camera": [50, 16]}),
    "calf raise machine": ("calf_raise", {}, {"camera": [45, 16]}),
    "hip abduction machine": ("hip_machine", {}, {"camera": [40, 16]}),
    # Cardio
    "treadmill": ("treadmill", {}, {"camera": [140, 22]}),
    "stationary bike": ("exercise_bike", {}, {"camera": [70, 14]}),
    "rowing machine": ("rowing_machine", {}, {"camera": [60, 22]}),
    "elliptical machine": ("elliptical", {}, {"camera": [65, 14]}),
    "stepmill machine": ("stepmill", {}, {"camera": [140, 16]}),
    "skierg machine": ("ski_erg", {}, {"camera": [140, 12]}),
    "upper body ergometer": ("upper_body_ergometer", {}, {"camera": [65, 14]}),
    "jump rope": ("jump_rope", {"length": 0.9}, {"camera": [15, 8]}),
    # Small kit
    "band": ("loop_band", {}, {"camera": [35, 18]}),
    "resistance band": ("resistance_band", {}, {"camera": [15, 8]}),
    "stability ball": ("stability_ball", {}, {"camera": [30, 14]}),
    "medicine ball": ("medicine_ball", {}, {"camera": [30, 14]}),
    "bosu ball": ("bosu_ball", {}, {"camera": [30, 18]}),
    "roller": ("foam_roller", {}, {"camera": [50, 22]}),
    "massage ball": ("massage_ball", {}, {"camera": [30, 16]}),
    "wheel roller": ("ab_wheel", {}, {"camera": [35, 18]}),
    "sliders": ("sliders", {}, {"camera": [30, 40]}),
    "tire": ("tire", {}, {"camera": [30, 32]}),
    "hammer": ("sledgehammer", {}, {"rotation": [0, 0, 55], "camera": [25, 10]}),
    "exercise mat": ("mat", {"rolled": 1}, {"camera": [50, 30]}),
}
# The weights that come in sizes (kg) and the size the plain picture of the id shows.
SIZES = {
    "dumbbell": ([2.5, 5, 10, 15, 20, 25, 30, 40, 50], 15),
    "kettlebell": ([4, 8, 12, 16, 20, 24, 32, 40], 16),
    "weight plate": ([1.25, 2.5, 5, 10, 15, 20, 25], 10),
}

# The colours bands are sold in: BAND_COLORS of frontend/src/lib/bands.js, the same ids and the
# same shades as the dots and swatches beside the strengths.
BAND_COLORS = {"yellow": (245, 197, 24), "orange": (240, 140, 0), "red": (229, 56, 59), "pink": (240, 101, 149),
               "purple": (156, 54, 181), "blue": (28, 126, 214), "green": (47, 158, 68), "black": (43, 45, 49)}
BANDS = ["band", "resistance band"]
# How a render is recoloured (recolour below): part of every colour's file name, so a change here renames them.
TINT = {"window": [28, 45], "sat": [0.12, 0.30], "v": 1}

slug = lambda gear_id: gear_id.replace(" ", "-").replace("'", "")
num = lambda kg: ("%g" % kg)
tint_name = lambda gear_id, level, base: f"{slug(gear_id)}@{level}-" + hashlib.sha1(
    json.dumps([base, level, BAND_COLORS[level], TINT, SIDE, QUALITY], sort_keys=True).encode()).hexdigest()[:8]


def recolour(webp, rgb, out):
    """The picture `webp` with its rubber in colour `rgb`, written to `out`.

    The rubber is whatever has the picture's commonest strong colour: the whole loop, the tube of
    the band with handles (its straps and grips are another colour and stay as they are). Each of
    those pixels takes the new hue and keeps its shading: as much lighter or darker, and as much
    more or less saturated, than the rubber's own lit colour as it was. The soft rim around the
    piece and the anti-aliased edge have little colour of their own and follow by that much."""
    import colorsys
    import numpy as np
    from PIL import Image
    px = np.asarray(Image.open(webp).convert("RGBA")).astype(np.float32) / 255
    rgb0, alpha = px[..., :3], px[..., 3]
    mx, mn = rgb0.max(-1), rgb0.min(-1)
    v, d = mx, mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    safe = np.maximum(d, 1e-6)
    r, g, b = rgb0[..., 0], rgb0[..., 1], rgb0[..., 2]
    hue = np.where(mx == r, ((g - b) / safe) % 6, np.where(mx == g, (b - r) / safe + 2, (r - g) / safe + 4)) * 60
    strong = (alpha > 0.5) & (s > 0.4) & (v > 0.15)
    if not strong.any():
        raise SystemExit(f"{webp.name}: nothing coloured in it to recolour")
    hist = np.bincount((hue[strong] // 10).astype(int) % 36, minlength=36)
    peak = int(hist.argmax())
    near = strong & (np.abs((hue - (peak * 10 + 5) + 180) % 360 - 180) < 25)
    rubber = float(np.degrees(np.arctan2(np.sin(np.radians(hue[near])).mean(), np.cos(np.radians(hue[near])).mean())) % 360)
    off = np.abs((hue - rubber + 180) % 360 - 180)
    ramp = lambda x, lo, hi: np.clip((x - lo) / (hi - lo), 0, 1)
    weight = (1 - ramp(off, *TINT["window"])) * ramp(s, *TINT["sat"])
    core = weight > 0.9
    v_ref, s_ref = float(np.percentile(v[core], 85)), float(np.percentile(s[core], 50))
    th, ts, tv = colorsys.rgb_to_hsv(*[c / 255 for c in rgb])
    new_s, new_v = np.clip(ts * s / s_ref, 0, 1), np.clip(tv * v / v_ref, 0, 1)
    # HSV back to RGB with the one hue everywhere.
    h6 = th * 6
    k = lambda n: (n + h6) % 6
    chan = lambda n: new_v - new_v * new_s * np.clip(np.minimum(k(n), 4 - k(n)), 0, 1)
    tinted = np.stack([chan(5), chan(3), chan(1)], -1)
    mixed = rgb0 * (1 - weight[..., None]) + tinted * weight[..., None]
    res = np.concatenate([mixed, alpha[..., None]], -1)
    Image.fromarray(np.round(res * 255).astype("uint8"), "RGBA").save(out, quality=QUALITY, method=4, exact=False)


def js(s):
    """A JavaScript string literal in single quotes (a gear id can hold an apostrophe: captain's chair)."""
    return "'" + str(s).replace("\\", "\\\\").replace("'", "\\'") + "'"


def data_line(gear_id, file, sizes=None):
    if not sizes:
        return f"  {js(gear_id)}: {{ file: {js(file)} }},"
    inner = ", ".join(f"{js(k)}: {js(v)}" for k, v in sizes.items())
    return f"  {js(gear_id)}: {{ file: {js(file)}, sizes: {{ {inner} }} }},"


def tints(base_of, force):
    """The colours of every band whose own picture is `base_of[gear id]`: made where missing,
    older ones removed. → { gear id: { colour: file name } }, made count, removed count."""
    out, made, removed = {}, 0, 0
    for gear_id in BANDS:
        base = base_of.get(gear_id)
        if not base or not (OUT / f"{base}.webp").exists():
            continue
        out[gear_id] = {level: tint_name(gear_id, level, base) for level in BAND_COLORS}
        for level, name in out[gear_id].items():
            if force or not (OUT / f"{name}.webp").exists():
                recolour(OUT / f"{base}.webp", BAND_COLORS[level], OUT / f"{name}.webp")
                made += 1
        keep = {f"{n}.webp" for n in out[gear_id].values()}
        for f in OUT.glob(f"{slug(gear_id)}@*.webp"):
            if f.name not in keep:
                f.unlink()
                removed += 1
    return out, made, removed


def tints_only(force):
    """--tints: the bands' colours from the renders on disk, and their lines of the data file."""
    row = re.compile(r"^  '((?:[^'\\]|\\.)+)': \{ file: '([^']+)'")
    lines = DATA_JS.read_text().split("\n")
    base_of = {m.group(1): m.group(2) for m in map(row.match, lines) if m}
    sizes, made, removed = tints(base_of, force)
    if not sizes:
        sys.exit("no band render in " + str(OUT.relative_to(APP)) + ": render the gear first")
    lines = [data_line(m.group(1), m.group(2), sizes[m.group(1)]) if (m := row.match(l)) and m.group(1) in sizes else l for l in lines]
    DATA_JS.write_text("\n".join(lines))
    print(f"{len(sizes)} bands, {sum(map(len, sizes.values()))} colours, {made} made, {removed} stale removed")
    print(f"wrote {DATA_JS.relative_to(APP)}")
    if "--sheet" in sys.argv:
        dark = pathlib.Path(sys.argv[sys.argv.index("--sheet") + 1])
        files = [(n, OUT / f"{n}.webp") for g in sizes for n in [base_of[g], *sizes[g].values()]]
        sheet(files, dark, (28, 28, 30))
        sheet(files, dark.with_name(dark.stem + "-light" + dark.suffix), (242, 242, 247))
        print(f"contact sheets: {dark} and {dark.with_name(dark.stem + '-light' + dark.suffix)}")


def jobs_for(only):
    jobs = []
    for gear_id, (kind, params, extra) in GEAR.items():
        if only and gear_id not in only:
            continue
        base = {"type": kind, "rotation": extra.get("rotation", [0, 0, 0]), "dofs": extra.get("dofs", {}),
                "camera": extra.get("camera", CAMERA), "size": RENDER}
        if gear_id in SIZES:
            sizes, _ = SIZES[gear_id]
            lead = f"{slug(gear_id)}@{num(max(sizes))}"
            for kg in sizes:
                jobs.append({**base, "name": f"{slug(gear_id)}@{num(kg)}", "gear": gear_id, "kg": kg,
                             "params": {**params, "kg": kg}, "frame": lead})
        else:
            jobs.append({**base, "name": slug(gear_id), "gear": gear_id, "params": params})
    return jobs


def node(jobs, *args):
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(jobs, f)
    try:
        r = subprocess.run(["node", str(HELPER), str(GEN), f.name, *args], capture_output=True, text=True, timeout=1800)
    finally:
        os.unlink(f.name)
    if r.returncode != 0:
        sys.exit("gear_render.mjs failed:\n" + (r.stderr or r.stdout)[-2000:])
    return json.loads(r.stdout.strip().splitlines()[-1])


def to_webp(png, webp):
    from PIL import Image, ImageFilter
    im = Image.open(png).convert("RGBA")
    # Scaled with the colour premultiplied, so a transparent pixel's black does not bleed into the edge.
    small = im.convert("RGBa").resize((SIDE, SIDE), Image.LANCZOS).convert("RGBA")
    alpha = small.getchannel("A")
    halo = alpha.filter(ImageFilter.MaxFilter(RIM["grow"])).filter(ImageFilter.GaussianBlur(RIM["blur"]))
    rim = Image.new("RGBA", small.size, RIM["color"] + (0,))
    rim.putalpha(halo.point(lambda v: round(v * RIM["alpha"])))
    Image.alpha_composite(rim, small).save(webp, quality=QUALITY, method=4, exact=False)


def sheet(files, path, bg):
    from PIL import Image, ImageDraw
    cell, cols, label = 150, 10, 16
    rows = -(-len(files) // cols)
    canvas = Image.new("RGB", (cols * cell, rows * (cell + label)), bg)
    d = ImageDraw.Draw(canvas)
    ink = (235, 235, 240) if sum(bg) < 300 else (20, 20, 24)
    for i, (name, f) in enumerate(files):
        im = Image.open(f).convert("RGBA").resize((cell - 8, cell - 8), Image.LANCZOS)
        x, y = (i % cols) * cell, (i // cols) * (cell + label)
        canvas.paste(im, (x + 4, y + 4), im)
        d.text((x + 4, y + cell), name[:24], fill=ink)
    canvas.save(path)


def main():
    force = "--force" in sys.argv
    if "--tints" in sys.argv:
        return tints_only(force)
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    unknown = (only or set()) - set(GEAR)
    if unknown:
        sys.exit("no such gear: " + ", ".join(sorted(unknown)))
    all_jobs = jobs_for(None)
    hashes = node(all_jobs, "hash")
    OUT.mkdir(parents=True, exist_ok=True)
    post = json.dumps([SIDE, QUALITY, RIM], sort_keys=True)      # what happens to a render after it is drawn
    stamp = lambda name: hashlib.sha1((hashes[name] + post).encode()).hexdigest()[:8]
    file_of = {j["name"]: f"{j['name']}-{stamp(j['name'])}" for j in all_jobs}
    todo = [j for j in all_jobs if (not only or j["gear"] in only) and (force or not (OUT / f"{file_of[j['name']]}.webp").exists())]
    print(f"{len(GEAR)} pieces, {len(all_jobs)} pictures, {len(todo)} to render")
    if todo:
        wanted = {j["name"] for j in todo}
        tmp = pathlib.Path(tempfile.mkdtemp(prefix="afitapp-gear-"))
        try:
            node([{**j, "render": j["name"] in wanted} for j in all_jobs], "render", str(tmp))
            for j in todo:
                to_webp(tmp / f"{j['name']}.png", OUT / f"{file_of[j['name']]}.webp")
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    # The colours of the bands, recoloured from the renders that are there now.
    band_sizes, tinted, _ = tints({g: file_of[slug(g)] for g in BANDS if g in GEAR}, force)
    # What is no longer the picture of anything: an older render of a piece that changed.
    keep = {f"{v}.webp" for v in file_of.values()} | {f"{n}.webp" for names in band_sizes.values() for n in names.values()}
    stale = [f for f in OUT.glob("*.webp") if f.name not in keep]
    for f in stale:
        f.unlink()

    lines = ["// Generated by scripts/afitapp/build_gear_media.py: the picture of each piece of gear a gym is",
             "// ticked from (lib/gear.js), rendered from afitapp's own 3D models, and the picture of each size",
             "// of the weights that come in sizes (catalogue/media-afitapp/gear/). Do not edit by hand.",
             "export const GEAR_MEDIA = {"]
    for gear_id in GEAR:
        if gear_id in SIZES:
            sizes, shown = SIZES[gear_id]
            inner = ", ".join(f"{js(num(kg))}: {js(file_of[f'{slug(gear_id)}@{num(kg)}'])}" for kg in sizes)
            lines.append(f"  {js(gear_id)}: {{ file: {js(file_of[f'{slug(gear_id)}@{num(shown)}'])}, sizes: {{ {inner} }} }},")
        else:
            lines.append(data_line(gear_id, file_of[slug(gear_id)], band_sizes.get(gear_id)))
    lines.append("}")
    DATA_JS.write_text("\n".join(lines) + "\n")

    total = sum(f.stat().st_size for f in OUT.glob("*.webp"))
    biggest = max(OUT.glob("*.webp"), key=lambda f: f.stat().st_size)
    print(f"rendered {len(todo)}, recoloured {tinted}, removed {len(stale)} stale, {len(keep)} files, {total / 1024:.0f} KB "
          f"(largest {biggest.name}, {biggest.stat().st_size / 1024:.1f} KB)")
    print(f"wrote {DATA_JS.relative_to(APP)}")
    if "--sheet" in sys.argv:
        dark = pathlib.Path(sys.argv[sys.argv.index("--sheet") + 1])
        files = [(j["name"], OUT / f"{file_of[j['name']]}.webp") for j in all_jobs]
        files += [(n, OUT / f"{n}.webp") for names in band_sizes.values() for n in names.values()]
        sheet(files, dark, (28, 28, 30))
        sheet(files, dark.with_name(dark.stem + "-light" + dark.suffix), (242, 242, 247))
        print(f"contact sheets: {dark} and {dark.with_name(dark.stem + '-light' + dark.suffix)}")


if __name__ == "__main__":
    main()
