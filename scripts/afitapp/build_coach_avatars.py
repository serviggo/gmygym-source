#!/usr/bin/env python3
"""Renders the profile picture of each AI coach persona from afitapp's own 3D human model.

Each coach is the 3D animation generator's MakeHuman persona (../3dAnimationGenerator: real male and
female bodies and faces, skin tones, hair, eye colours, gym clothes), dressed and lit as that coach,
standing in the neutral pose (arms down) and framed head and shoulders on a soft background in the
coach's colour. scripts/afitapp/coach_render.mjs draws it at 512 x 512; this writes

    catalogue/media-afitapp/coach/<id>-<hash>.webp       256 x 256, the profile picture
    catalogue/media-afitapp/coach/<id>@96-<hash>.webp    96 x 96, for the small chat bubbles
    frontend/src/lib/coach-avatars-data.js               coach id -> file names (generated)

The app shows them in a circle, so the face sits in the middle with room above the hair and the
chin clear of the edge of the circle; the background fills the square.

The hash is of the coach's settings, the render and post settings, the renderer, the generator's
persona and code and the textures the picture reads, so a coach that changed gets a new file name
(the web server tells browsers to keep media for a month), its old files are removed, and an
unchanged one is skipped. These files are ours: nothing here reads or copies the licensed media in
catalogue/media/.

Run it with the generator's Python, which has Pillow:
    ../3dAnimationGenerator/.venv/bin/python scripts/afitapp/build_coach_avatars.py [--force] [--only easy,intense] [--sheet out.png]

--sheet also writes a contact sheet of the four, square and in the circle the app crops them to.
"""
import hashlib, json, os, pathlib, shutil, subprocess, sys, tempfile

APP = pathlib.Path(__file__).resolve().parents[2]
GEN = pathlib.Path(os.environ.get("ANIM_GENERATOR", APP.parent / "3dAnimationGenerator"))
OUT = APP / "catalogue" / "media-afitapp" / "coach"
DATA_JS = APP / "frontend" / "src" / "lib" / "coach-avatars-data.js"
HELPER = pathlib.Path(__file__).with_name("coach_render.mjs")
RENDER, SS, SIDE, SMALL, QUALITY = 512, 3, 256, 96, 82
# A touch of sharpening after the scale-down, so a face 40 px tall in a chat bubble still has eyes.
SHARPEN = {SIDE: (0.8, 40, 2), SMALL: (0.6, 70, 1)}
# The chat bubble is cut closer (this share of the picture, the eyes kept at the same height), so the face is larger.
ZOOM = {SIDE: 1.0, SMALL: 0.8}
EYE = 0.45

# Lights, relative to the camera: key and fill are [right, up, towards the camera].
SOFT = {"key": [-0.6, 0.5, 1], "keyStrength": 0.68, "fillStrength": 0.2, "ambient": 0.13, "sky": 0.1, "rim": 0.2}
EVEN = {**SOFT, "keyStrength": 0.82, "fillStrength": 0.26, "ambient": 0.16, "sky": 0.12, "rim": 0.24}  # darker skin
HARD = {"key": [-1.6, 0.6, 0.6], "keyStrength": 0.95, "fillStrength": 0.1, "ambient": 0.07, "sky": 0.07,
        "rim": 0.5, "rimColor": [1, 0.78, 0.6]}

# The coaches (ids fixed by the app, see lib/coach.js). face: millimetres the inner brows and the
# corners of the mouth are lifted (the neutral MakeHuman face reads as a frown); gaze: how far the
# eyes turn to the camera; camera: [azimuth, elevation] in degrees, 0 = from the front.
COACHES = {
    # Sunny: gentle, for beginners. Warm, open, a little smile, head tilted.
    "easy": {
        "body": {"sex": "female"},
        "look": {"skin_tone": "medium", "hair": "long", "hair_color": "#b98a52", "eyes": "green",
                 "outfit": "tee_leggings", "colors": {"top": "#fff4e6"}},
        "pose": {"neck": {"lateral": -5, "rotation": 4}, "spine": {"lateral": 1}},
        "face": {"smile": 5.5, "brows": 3.5, "smileWidth": 11}, "gaze": 1,
        "camera": [16, 3], "frame": {"half": 0.19, "eye": 0.45}, "light": SOFT,
        "materials": {"skinShine": 0.35, "eyes": [0.8, 0.86, 0.8]},
        "bg": {"inner": "#ffe4d2", "outer": "#f5ab86"},
    },
    # Alex: the everyday all-round coach. Neutral, confident.
    "balanced": {
        "body": {"sex": "male"},
        "look": {"skin_tone": "brown", "hair": "crop", "hair_color": "black", "outfit": "casual",
                 "colors": {"top": "#24364f"}},
        "pose": {"neck": {"rotation": -3}},
        "face": {"smile": 4, "brows": 2.5}, "gaze": 1,
        "camera": [-14, 2], "frame": {"half": 0.2, "eye": 0.45}, "light": EVEN,
        "materials": {"skinShine": 0.35},
        "bg": {"inner": "#8fdccd", "outer": "#2a8c80"},
    },
    # Max: demanding performance coach. Athletic, lean, serious, hard side light, stubble.
    "intense": {
        "body": {"sex": "male", "build": "muscular", "muscle": 1.35, "body_fat": 0.05, "neck_length": 0.92},
        "look": {"skin_tone": "light", "hair": "textured", "hair_color": "dark_brown", "eyes": "blue",
                 "outfit": "casual", "colors": {"top": "#1d1e22"}},
        "pose": {"neck": {"flexion": 3}},
        "face": {"brows": -1.5}, "gaze": 1, "stubble": 0.5,
        "camera": [22, 0], "frame": {"half": 0.21, "eye": 0.45}, "light": HARD,
        "materials": {"skinShine": 0.4, "wrap": 0.15, "skin": [1, 0.95, 0.9]},
        "bg": {"inner": "#ff8d5a", "outer": "#a5291c"},
    },
    # Nora: low impact, mobility, health and longevity. Older, calm: silver hair pulled back.
    "wellness": {
        "body": {"sex": "female", "body_fat": 0.45},
        "look": {"skin_tone": "dark", "hair": "ponytail", "hair_color": "grey", "outfit": "sport_shorts",
                 "colors": {"top": "#9cc5b4"}},
        "pose": {"neck": {"lateral": 3, "rotation": -6}},
        "face": {"smile": 6.5, "brows": 3.5, "smileWidth": 11}, "gaze": 1,
        "camera": [-8, 3], "frame": {"half": 0.19, "eye": 0.45}, "light": EVEN,
        "materials": {"skinShine": 0.35},
        "bg": {"inner": "#e6e0fb", "outer": "#9b90d6"},
    },
}
NAMES = {"easy": "Sunny", "balanced": "Alex", "intense": "Max", "wellness": "Nora"}


def jobs():
    return [{"name": cid, "size": RENDER, "ss": SS, **c} for cid, c in COACHES.items()]


def node(job_list, *args):
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(job_list, f)
    try:
        r = subprocess.run(["node", str(HELPER), str(GEN), f.name, *args], capture_output=True, text=True, timeout=1800)
    finally:
        os.unlink(f.name)
    if r.returncode != 0:
        sys.exit("coach_render.mjs failed:\n" + (r.stderr or r.stdout)[-2000:])
    return json.loads(r.stdout.strip().splitlines()[-1])


def decode_textures(names, into):
    """The generator's full-size textures as raw RGBA, for the helper (Node has no WebP decoder)."""
    from PIL import Image
    for name in names:
        im = Image.open(GEN / "public" / "assets" / "tex" / f"{name}.webp").convert("RGBA")
        (into / f"{name}.rgba").write_bytes(im.tobytes())


def save(png, side, path):
    from PIL import Image, ImageFilter
    im = Image.open(png).convert("RGB")
    if ZOOM[side] < 1:
        n, w = im.width, round(im.width * ZOOM[side])
        x, y = (n - w) // 2, round(EYE * n - EYE * w)
        im = im.crop((x, y, x + w, y + w))
    im = im.resize((side, side), Image.LANCZOS)
    radius, percent, threshold = SHARPEN[side]
    im.filter(ImageFilter.UnsharpMask(radius=radius, percent=percent, threshold=threshold)).save(path, quality=QUALITY, method=6)


def sheet(files, path):
    """The four side by side: square at full size, then in the app's circle at full size and at 96 px."""
    from PIL import Image, ImageDraw
    pad, label = 16, 18
    cols = len(files)
    W, H = cols * (SIDE + pad) + pad, pad + SIDE + pad + SIDE + pad + SMALL + pad + label
    canvas = Image.new("RGB", (W, H), (28, 28, 30))
    d = ImageDraw.Draw(canvas)
    def circle(im):
        mask = Image.new("L", (im.width * 4, im.height * 4), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, mask.width - 1, mask.height - 1), fill=255)
        return mask.resize(im.size, Image.LANCZOS)
    for i, (cid, big, small) in enumerate(files):
        x = pad + i * (SIDE + pad)
        a = Image.open(big).convert("RGB"); b = Image.open(small).convert("RGB")
        canvas.paste(a, (x, pad))
        canvas.paste(a, (x, pad * 2 + SIDE), circle(a))
        canvas.paste(b, (x + (SIDE - SMALL) // 2, pad * 3 + SIDE * 2), circle(b))
        d.text((x, H - label), f"{NAMES[cid]} ({cid})", fill=(235, 235, 240))
    path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(path)


def main():
    force = "--force" in sys.argv
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    unknown = (only or set()) - set(COACHES)
    if unknown:
        sys.exit("no such coach: " + ", ".join(sorted(unknown)))
    all_jobs = jobs()
    info = node(all_jobs, "hash")
    post = json.dumps([SIDE, SMALL, QUALITY, SHARPEN, ZOOM, EYE], sort_keys=True)     # what happens to a render after it is drawn
    stamp = {cid: hashlib.sha1((info[cid]["hash"] + post).encode()).hexdigest()[:8] for cid in COACHES}
    big = {cid: f"{cid}-{stamp[cid]}" for cid in COACHES}
    small = {cid: f"{cid}@{SMALL}-{stamp[cid]}" for cid in COACHES}
    have = lambda cid: (OUT / f"{big[cid]}.webp").exists() and (OUT / f"{small[cid]}.webp").exists()
    todo = [j for j in all_jobs if (not only or j["name"] in only) and (force or not have(j["name"]))]
    print(f"{len(COACHES)} coaches, {len(todo)} to render")
    OUT.mkdir(parents=True, exist_ok=True)
    if todo:
        tmp = pathlib.Path(tempfile.mkdtemp(prefix="afitapp-coach-"))
        try:
            (tmp / "tex").mkdir(); (tmp / "png").mkdir()
            decode_textures(sorted({t for j in todo for t in info[j["name"]]["textures"]}), tmp / "tex")
            node(todo, "render", str(tmp / "png"), str(tmp / "tex"))
            for j in todo:
                cid = j["name"]
                save(tmp / "png" / f"{cid}.png", SIDE, OUT / f"{big[cid]}.webp")
                save(tmp / "png" / f"{cid}.png", SMALL, OUT / f"{small[cid]}.webp")
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    # What is no longer the picture of anyone: an older render of a coach that changed.
    keep = {f"{n}.webp" for n in [*big.values(), *small.values()]}
    stale = [f for f in OUT.glob("*.webp") if f.name not in keep]
    for f in stale:
        f.unlink()

    lines = ["// Generated by scripts/afitapp/build_coach_avatars.py: the profile picture of each AI coach persona,",
             "// rendered from afitapp's own 3D human model (catalogue/media-afitapp/coach/, served from",
             "// exercise-media/own/coach/), 256 px and 96 px for the chat bubbles. Do not edit by hand.",
             "export const COACH_AVATARS = {"]
    lines += [f"  {cid}: {{ file: '{big[cid]}', small: '{small[cid]}' }}," for cid in COACHES]
    lines.append("}")
    DATA_JS.write_text("\n".join(lines) + "\n")

    for cid in COACHES:
        print(f"  {cid:9} {NAMES[cid]:6} {big[cid]}.webp {(OUT / f'{big[cid]}.webp').stat().st_size / 1024:.1f} KB, "
              f"{small[cid]}.webp {(OUT / f'{small[cid]}.webp').stat().st_size / 1024:.1f} KB")
    print(f"rendered {len(todo)}, removed {len(stale)} stale")
    print(f"wrote {DATA_JS.relative_to(APP)}")
    if "--sheet" in sys.argv:
        out = pathlib.Path(sys.argv[sys.argv.index("--sheet") + 1])
        sheet([(cid, OUT / f"{big[cid]}.webp", OUT / f"{small[cid]}.webp") for cid in COACHES], out)
        print(f"contact sheet: {out}")


if __name__ == "__main__":
    main()
