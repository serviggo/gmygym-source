#!/usr/bin/env python3
"""Renders afitapp's own exercise clips and stills from the 3D animation generator.

For every exercise the generator has finished (catalogue/manifest.json, status "done") this renders
the animation on the male and on the female figure, and writes

    catalogue/media-afitapp/clip/<id>[_f]-<hash>.webp    looping animated WebP, 360 x 360
    catalogue/media-afitapp/still/<id>[_f]-<hash>.webp   the end-range frame
    catalogue/media-afitapp/index.json                   what was built from what
    frontend/src/lib/own-media-data.js                   the ids the app swaps in (generated)

The hash is of the animation file and the render settings, so a changed animation gets a new file
name (the web server tells browsers to keep media for a month) and an unchanged one is skipped.
These files are ours: nothing here reads or copies the licensed media in catalogue/media/.

Run it with the generator's Python, which has Pillow:
    ../3dAnimationGenerator/.venv/bin/python scripts/afitapp/build_own_media.py [--force] [--only 0025,0043]

With --gpu <url> nothing is rendered here: the library and the clips come from the GPU render
endpoint next to the generator (scripts/afitapp/render_server.mjs, token in
~/.config/afitapp/render.token), which is where the animations are edited. Plain python3 is enough:
    python3 scripts/afitapp/build_own_media.py --gpu http://elekta-ws-wsl:8791
"""
import concurrent.futures, hashlib, json, os, pathlib, shutil, subprocess, sys, tempfile, urllib.request

APP = pathlib.Path(__file__).resolve().parents[2]
GEN = pathlib.Path(os.environ.get("ANIM_GENERATOR", APP.parent / "3dAnimationGenerator"))
OUT = APP / "catalogue" / "media-afitapp"
DATA_JS = APP / "frontend" / "src" / "lib" / "own-media-data.js"
SETTINGS = {"view": "clothed", "size": 360, "fps": 12, "camera": "40,12", "side": 360, "quality": 78, "v": 1}
SEXES = (("m", "male"), ("f", "female"))


def stamp(anim_path, sex):
    h = hashlib.sha1(anim_path.read_bytes())
    h.update(json.dumps(SETTINGS, sort_keys=True).encode()); h.update(sex.encode())
    return h.hexdigest()[:8]


def pil():
    from PIL import Image, ImageChops, ImageStat      # only the software path needs Pillow
    return Image, ImageChops, ImageStat


def square(frame, side):
    """Pads a frame to a square (backdrop colour above, floor colour below) and scales it."""
    Image = pil()[0]
    w, h = frame.size
    s = max(w, h)
    if w != h:
        canvas = Image.new("RGB", (s, s), frame.getpixel((2, 2)))
        if h < w:
            canvas.paste(Image.new("RGB", (s, (s - h + 1) // 2), frame.getpixel((2, h - 3))), (0, s - (s - h + 1) // 2))
        canvas.paste(frame, ((s - w) // 2, (s - h) // 2))
        frame = canvas
    return frame if s == side else frame.resize((side, side), Image.LANCZOS)


def render(job):
    ex_id, anim, key, sex, name = job
    Image, ImageChops, ImageStat = pil()
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="afitapp-clip-"))
    try:
        cmd = ["node", "tools/export_clip.mjs", str(anim), "--out", str(tmp), "--view", SETTINGS["view"],
               "--body", json.dumps({"sex": sex}), "--camera", SETTINGS["camera"],
               "--size", str(SETTINGS["size"]), "--fps", str(SETTINGS["fps"])]
        r = subprocess.run(cmd, cwd=GEN, capture_output=True, text=True, timeout=600)
        files = sorted(tmp.glob("frame_*.png"))
        if r.returncode != 0 or not files:
            return job, (r.stderr or r.stdout or "no frames").strip().splitlines()[-1][:200]
        frames = [square(Image.open(f).convert("RGB"), SETTINGS["side"]) for f in files]
        # The still is the frame furthest from the start: the end of the range, where the exercise reads best.
        diffs = [ImageStat.Stat(ImageChops.difference(frames[0], f).convert("L")).mean[0] for f in frames]
        still = frames[max(range(len(frames)), key=diffs.__getitem__)]
        (OUT / "clip").mkdir(parents=True, exist_ok=True); (OUT / "still").mkdir(parents=True, exist_ok=True)
        frames[0].save(OUT / "clip" / f"{name}.webp", save_all=True, append_images=frames[1:],
                       duration=round(1000 / SETTINGS["fps"]), loop=0, quality=SETTINGS["quality"], method=4)
        still.save(OUT / "still" / f"{name}.webp", quality=86, method=6)
        return job, None
    except Exception as e:  # one bad animation must not stop the batch
        return job, f"{type(e).__name__}: {e}"[:200]
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


GPU_SETTINGS = {"gpu": 1, "size": 480, "fps": 24, "quality": 76, "camera": "40,12", "v": 1}


def gpu_main(base, force, only):
    base = base.rstrip("/")
    token = (pathlib.Path.home() / ".config" / "afitapp" / "render.token").read_text().strip()

    def get(path, timeout=600):
        with urllib.request.urlopen(urllib.request.Request(base + path, headers={"Authorization": "Bearer " + token}), timeout=timeout) as r:
            return r.read()

    health = json.loads(urllib.request.urlopen(base + "/health", timeout=20).read())
    print("render endpoint:", health["renderer"])
    library = json.loads(get("/library"))["exercises"]
    wanted, jobs = {}, []
    for ex in library:
        stem = ex["file"][:-5]
        for key, sex in SEXES:
            h = hashlib.sha1((ex["sha"] + json.dumps(GPU_SETTINGS, sort_keys=True) + sex).encode()).hexdigest()[:8]
            name = f"{ex['id']}{'_f' if key == 'f' else ''}-{h}"
            wanted.setdefault(ex["id"], {"name": ex["name"], "file": ex["file"]})[key] = name
            have = (OUT / "clip" / f"{name}.webp").exists() and (OUT / "still" / f"{name}.webp").exists()
            if (force or not have) and (not only or ex["id"] in only):
                jobs.append((stem, sex, name))
    print(f"{len(wanted)} finished animations, {len(jobs)} clips to fetch")
    (OUT / "clip").mkdir(parents=True, exist_ok=True); (OUT / "still").mkdir(parents=True, exist_ok=True)
    q = f"size={GPU_SETTINGS['size']}&fps={GPU_SETTINGS['fps']}&quality={GPU_SETTINGS['quality']}&camera={GPU_SETTINGS['camera']}"

    def fetch(job):
        stem, sex, name = job
        try:
            (OUT / "clip" / f"{name}.webp").write_bytes(get(f"/render/{stem}?sex={sex}&{q}"))
            (OUT / "still" / f"{name}.webp").write_bytes(get(f"/render/{stem}?sex={sex}&{q}&still=1"))
            return job, None
        except Exception as e:  # one bad animation must not stop the batch
            (OUT / "clip" / f"{name}.webp").unlink(missing_ok=True)
            return job, f"{type(e).__name__}: {e}"[:200]

    failed = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=health.get("pages", 3)) as pool:
        for n, (job, err) in enumerate(pool.map(fetch, jobs), 1):
            if err:
                failed.append(job); print(f"[{n}/{len(jobs)}] FAILED {job[2]}: {err}")
            elif n % 20 == 0 or n == len(jobs):
                print(f"[{n}/{len(jobs)}] ok")
    return finish(wanted, failed)


def main():
    force = "--force" in sys.argv
    if "--gpu" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
        return gpu_main(sys.argv[sys.argv.index("--gpu") + 1], force, only)
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    manifest = json.loads((GEN / "catalogue" / "manifest.json").read_text())
    index_file = OUT / "index.json"
    index = json.loads(index_file.read_text()) if index_file.exists() else {}
    jobs, wanted = [], {}
    for ex in manifest["exercises"]:
        if ex.get("status") != "done" or not ex.get("file"):
            continue
        anim = GEN / "animations" / ex["file"]
        if not anim.exists():
            print(f"skip {ex['id']}: {ex['file']} is missing"); continue
        for key, sex in SEXES:
            name = f"{ex['id']}{'_f' if key == 'f' else ''}-{stamp(anim, sex)}"
            wanted.setdefault(ex["id"], {"name": ex["name"], "file": ex["file"]})[key] = name
            have = (OUT / "clip" / f"{name}.webp").exists() and (OUT / "still" / f"{name}.webp").exists()
            if (force or not have) and (not only or ex["id"] in only):
                jobs.append((ex["id"], anim, key, sex, name))
    print(f"{len(wanted)} finished animations, {len(jobs)} clips to render")
    failed = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, (os.cpu_count() or 2) - 1)) as pool:
        for n, (job, err) in enumerate(pool.map(render, jobs), 1):
            if err:
                failed.append((job[0], job[2], err)); print(f"[{n}/{len(jobs)}] FAILED {job[4]}: {err}")
            elif n % 10 == 0 or n == len(jobs):
                print(f"[{n}/{len(jobs)}] ok")
    return finish(wanted, failed)


def finish(wanted, failed):
    # Only what actually exists on disk goes into the index and into the app.
    index_file = OUT / "index.json"
    built = {}
    for ex_id, w in sorted(wanted.items()):
        ok = {k: w[k] for k, _ in SEXES if (OUT / "clip" / f"{w[k]}.webp").exists() and (OUT / "still" / f"{w[k]}.webp").exists()}
        if "m" in ok:
            built[ex_id] = {"name": w["name"], "file": w["file"], **ok}
    keep = {v[k] + ".webp" for v in built.values() for k in ("m", "f") if k in v}
    for sub in ("clip", "still"):
        for f in (OUT / sub).glob("*.webp") if (OUT / sub).exists() else []:
            if f.name not in keep:
                f.unlink()
    OUT.mkdir(parents=True, exist_ok=True)
    index_file.write_text(json.dumps(built, indent=1, ensure_ascii=False) + "\n")
    rows = "".join(f"  '{i}': {{ m: '{v['m']}'" + (f", f: '{v['f']}'" if "f" in v else "") + " },\n" for i, v in built.items())
    DATA_JS.write_text("// Generated by scripts/afitapp/build_own_media.py: the exercises afitapp has its own animation for,\n"
                       "// and the file each figure shows (catalogue/media-afitapp/). Do not edit by hand.\n"
                       "export const OWN_MEDIA = {\n" + rows + "}\n")
    size = sum(f.stat().st_size for f in OUT.rglob("*.webp")) / 1e6
    print(f"{len(built)} exercises with own media, {size:.1f} MB, {len(failed)} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
