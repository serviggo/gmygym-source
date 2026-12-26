#!/usr/bin/env python3
"""Packs the PNG frames written by gpu_export.mjs into looping WebP clips and a still.

    python assemble_clips.py <frames root> <output dir> [--quality 80]

Each <frames root>/<name>/ becomes <output dir>/clip/<name>.webp and <output dir>/still/<name>.webp.
The frames are transparent; they are set on afitapp's ink backdrop here, so the look of the
background is one place to change.
"""
import concurrent.futures, json, pathlib, sys
from PIL import Image, ImageChops, ImageStat

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
quality = int(sys.argv[sys.argv.index("--quality") + 1]) if "--quality" in sys.argv else 80
TOP, BOTTOM = (30, 37, 82), (14, 19, 48)   # ink-700-ish fading to ink-900


def backdrop(size):
    w, h = size
    col = Image.new("RGB", (1, h))
    col.putdata([tuple(round(TOP[k] + (BOTTOM[k] - TOP[k]) * y / max(1, h - 1)) for k in range(3)) for y in range(h)])
    return col.resize((w, h))


def pack(d):
    meta = json.loads((d / "clip.json").read_text())
    files = sorted(d.glob("frame_*.png"))
    if not files:
        return d.name, "no frames"
    bg = backdrop(Image.open(files[0]).size)
    frames = []
    for f in files:
        im = Image.open(f).convert("RGBA"); fr = bg.copy(); fr.paste(im, (0, 0), im); frames.append(fr)
    (out / "clip").mkdir(parents=True, exist_ok=True); (out / "still").mkdir(parents=True, exist_ok=True)
    frames[0].save(out / "clip" / f"{d.name}.webp", save_all=True, append_images=frames[1:], duration=round(1000 / meta["fps"]), loop=0, quality=quality, method=4)
    diffs = [ImageStat.Stat(ImageChops.difference(frames[0], f).convert("L")).mean[0] for f in frames]
    frames[max(range(len(frames)), key=diffs.__getitem__)].save(out / "still" / f"{d.name}.webp", quality=88, method=6)
    return d.name, round((out / "clip" / f"{d.name}.webp").stat().st_size / 1024)


dirs = [d for d in sorted(src.iterdir()) if (d / "clip.json").exists()]
with concurrent.futures.ProcessPoolExecutor() as pool:
    for name, kb in pool.map(pack, dirs):
        print(name, kb if isinstance(kb, str) else f"{kb} kB")
