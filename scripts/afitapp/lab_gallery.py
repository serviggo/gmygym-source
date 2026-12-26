#!/usr/bin/env python3
"""Builds the preview gallery for a batch of model-authored animations.

For every exercise in <generator>/out/<tag>/results.jsonl that produced a file, this renders a
looping clip (clothed, default male), asks the validator about the default male and female, and
writes data.json next to the gallery page, which reloads it by itself.

    ../3dAnimationGenerator/.venv/bin/python scripts/afitapp/lab_gallery.py --tag deepseek_batch [--watch 120]
        [--pull host:path/to/out/<tag>/] [--pull-log host:path/batch.log] [--gpu http://host:8791]

--pull copies the batch folder from the machine that runs the batch before each pass. --gpu renders
the clips through the GPU render endpoint (scripts/afitapp/render_server.mjs; token in
~/.config/afitapp/render.token) instead of the software renderer here.
"""
import json, os, pathlib, shutil, subprocess, sys, tempfile, time, urllib.request, urllib.error
from PIL import Image

APP = pathlib.Path(__file__).resolve().parents[2]
GEN = pathlib.Path(os.environ.get("ANIM_GENERATOR", APP.parent / "3dAnimationGenerator"))
arg = lambda k, d=None: sys.argv[sys.argv.index("--" + k) + 1] if "--" + k in sys.argv else d
TAG = arg("tag", "deepseek_batch")
SITE = APP / "site" / "press" / arg("dir", "lab-7k3q")
SRC = GEN / "out" / TAG
GPU, PULL, PULL_LOG = arg("gpu"), arg("pull"), arg("pull-log")
TOKEN_FILE = pathlib.Path.home() / ".config" / "afitapp" / "render.token"


def node(args, timeout=300):
    r = subprocess.run(["node", *args], cwd=GEN, capture_output=True, text=True, timeout=timeout)
    return r.returncode, (r.stdout or "") + (r.stderr or "")


def validate(rel, body):
    _, out = node(["bin/anim.js", "validate", rel, "--body", json.dumps(body), "--view", "clothed"])
    lines = [l for l in out.splitlines() if l.startswith(("WARNING", "ERROR")) or "valid" in l]
    if any("valid, no warnings" in l for l in lines):
        return {"ok": True, "text": "valid"}
    errors = sum(l.startswith("ERROR") for l in lines); warnings = sum(l.startswith("WARNING") for l in lines)
    first = next((l for l in lines if l.startswith(("ERROR", "WARNING"))), (lines or ["no output"])[0])
    return {"ok": False, "text": (f"{errors} errors" if errors else f"{warnings} warnings"), "first": first[:220]}


def gpu_clip(rel, name):
    req = urllib.request.Request(GPU.rstrip("/") + "/render?size=480&fps=24&quality=76", data=(GEN / rel).read_bytes(),
                                 headers={"Content-Type": "application/json", "Authorization": "Bearer " + TOKEN_FILE.read_text().strip()})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            (SITE / "clips" / f"{name}.webp").write_bytes(r.read())
        return f"clips/{name}.webp", None
    except urllib.error.HTTPError as e:
        try: msg = json.loads(e.read()).get("error", "")
        except ValueError: msg = ""
        return None, f"render endpoint: {e.code} {msg}"[:220]
    except OSError as e:
        return None, f"render endpoint unreachable: {e}"[:220]


def pull():
    for src, dst in ((PULL, str(SRC) + "/"), (PULL_LOG, str(SRC / "batch.log"))):
        if src:
            subprocess.run(["rsync", "-az", "--exclude", "*.png", src, dst], capture_output=True, timeout=600)


def clip(rel, name):
    if GPU:
        return gpu_clip(rel, name)
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="lab-clip-"))
    try:
        code, out = node(["tools/export_clip.mjs", rel, "--out", str(tmp), "--view", "clothed", "--camera", "40,12", "--size", "300", "--fps", "12"])
        files = sorted(tmp.glob("frame_*.png"))
        if code != 0 or not files:
            return None, (out.strip().splitlines() or ["no frames"])[-1][:220]
        frames = [Image.open(f).convert("RGB") for f in files]
        frames[0].save(SITE / "clips" / f"{name}.webp", save_all=True, append_images=frames[1:], duration=round(1000 / 12), loop=0, quality=74, method=4)
        return f"clips/{name}.webp", None
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def build(cache):
    rows = []
    results = SRC / "results.jsonl"
    seen = set()
    for line in (results.read_text().splitlines() if results.exists() else []):
        try: r = json.loads(line)
        except ValueError: continue
        seen.add(r["name"])
        f = SRC / f"{r['name']}.json"
        item = {"id": r["id"], "name": r["name"], "title": r.get("title", ""), "state": "done", "finished": bool(r.get("finished")),
                "rounds": r.get("check_rounds"), "minutes": r.get("minutes"),
                "tokens": (r.get("prompt_tokens") or 0) + (r.get("completion_tokens") or 0), "error": r.get("error")}
        if f.exists():
            key = f"{'gpu' if GPU else 'cpu'}:{r['name']}:{f.stat().st_size}:{int(f.stat().st_mtime)}"
            if key not in cache:
                rel = str(f.relative_to(GEN))
                url, err = clip(rel, r["name"])
                cache[key] = {"clip": url, "clip_error": err, "male": validate(rel, {}), "female": validate(rel, {"sex": "female"})}
            item.update(cache[key])
        else:
            item["state"] = "nofile"
        rows.append(item)
    # exercises a worker has started but not finished: a folder without a result line yet
    for d in sorted(p for p in SRC.iterdir() if p.is_dir()) if SRC.exists() else []:
        if d.name not in seen and d.name != "verify":
            rows.append({"id": d.name.rsplit("_", 1)[-1], "name": d.name, "title": d.name.rsplit("_", 1)[0].replace("_", " "), "state": "running"})
    log = SRC / "batch.log"
    tail = log.read_text().splitlines()[-1] if log.exists() and log.read_text().strip() else ""
    data = {"tag": TAG, "updated": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()), "status": tail, "items": rows}
    tmp = SITE / "data.json.tmp"; tmp.write_text(json.dumps(data, ensure_ascii=False)); tmp.replace(SITE / "data.json")
    return len(rows)


def main():
    (SITE / "clips").mkdir(parents=True, exist_ok=True)
    cache_file = SITE / ".cache.json"
    cache = json.loads(cache_file.read_text()) if cache_file.exists() else {}
    watch = int(arg("watch", 0))
    while True:
        pull()
        n = build(cache)
        cache_file.write_text(json.dumps(cache))
        print(time.strftime("%H:%M:%S"), n, "items", flush=True)
        if not watch: break
        time.sleep(watch)


if __name__ == "__main__":
    main()
