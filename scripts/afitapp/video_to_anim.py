#!/usr/bin/env python3
"""Turns a video of one person doing an exercise into an animation file for the generator.

    venv-pose/bin/python video_to_anim.py clip.mp4 --out squat.json [--name "Squat"] [--id 0043]
                                          [--keys 16] [--report report.json]

Use footage you have the rights to (your own recording, or openly licensed video). The input can be
a video file or an animated WebP/GIF.

How it works: MediaPipe Pose finds 33 body landmarks in 3D in every frame. From those this computes
the generator's own anatomical angles (trunk lean, shoulder plane/elevation/rotation, elbow, hip,
knee, ankle), smooths them, cuts out one repetition, and writes it as keyframes. What a camera cannot
give is left for the next step: equipment, grips and which muscles work are not in the file, so open
the result in the studio and ask the model to add them, or add them by hand.

Needs: pip install "mediapipe==0.10.21" opencv-python-headless numpy pillow   (newer MediaPipe dropped this API)
"""
import json, math, sys, pathlib
import numpy as np

arg = lambda k, d=None: sys.argv[sys.argv.index("--" + k) + 1] if "--" + k in sys.argv else d
# MediaPipe landmark numbers
L_SH, R_SH, L_EL, R_EL, L_WR, R_WR = 11, 12, 13, 14, 15, 16
L_HIP, R_HIP, L_KNEE, R_KNEE, L_ANK, R_ANK, L_HEEL, R_HEEL, L_TOE, R_TOE = 23, 24, 25, 26, 27, 28, 29, 30, 31, 32
NOSE, L_EAR, R_EAR = 0, 7, 8


def read_frames(path):
    """Frames as RGB arrays, and the frame rate."""
    p = pathlib.Path(path)
    if p.suffix.lower() in (".webp", ".gif"):
        from PIL import Image
        im = Image.open(p); frames, durs = [], []
        for i in range(getattr(im, "n_frames", 1)):
            im.seek(i); frames.append(np.array(im.convert("RGB"))); durs.append(im.info.get("duration", 40) or 40)
        return frames, 1000.0 / (sum(durs) / len(durs))
    import cv2
    cap = cv2.VideoCapture(str(p)); fps = cap.get(cv2.CAP_PROP_FPS) or 30.0; frames = []
    while True:
        ok, f = cap.read()
        if not ok: break
        frames.append(cv2.cvtColor(f, cv2.COLOR_BGR2RGB))
    return frames, fps


def landmarks(frames):
    """World landmarks per frame as (33, 3) in metres: x to the person's left when they face the
    camera, y up, z toward the camera. A frame where no person is found is None."""
    import mediapipe as mp
    out, vis = [], []
    with mp.solutions.pose.Pose(static_image_mode=False, model_complexity=2, smooth_landmarks=True, min_detection_confidence=0.5, min_tracking_confidence=0.5) as pose:
        for f in frames:
            r = pose.process(f)
            if not r.pose_world_landmarks:
                out.append(None); vis.append(None); continue
            lm = r.pose_world_landmarks.landmark
            out.append(np.array([[p.x, -p.y, -p.z] for p in lm]))          # MediaPipe has y down and z away from the camera
            vis.append(np.array([p.visibility for p in lm]))
    return out, vis


def unit(v):
    n = np.linalg.norm(v); return v / n if n > 1e-9 else v
deg = lambda r: float(np.degrees(r))
angle = lambda a, b: deg(math.acos(max(-1.0, min(1.0, float(np.dot(unit(a), unit(b)))))))
UP = np.array([0.0, 1.0, 0.0])


def frame_angles(P, lying=0):
    """The generator's joint angles for one frame of landmarks. lying: 0 upright, 1 face down, -1 on the back."""
    mid_hip, mid_sh = (P[L_HIP] + P[R_HIP]) / 2, (P[L_SH] + P[R_SH]) / 2
    X = unit(P[L_HIP] - P[R_HIP])                       # the person's left
    Y = unit(mid_sh - mid_hip); Y = unit(Y - X * np.dot(Y, X))      # up along the trunk
    Z = np.cross(X, Y)                                  # the way the chest faces
    # root: how the trunk sits in the world
    # Upright, the chest gives the heading. Lying down it points at the floor or the ceiling, so the
    # line from feet to head does: ahead of a body that lies face down, behind one that lies on its back.
    heading = unit((Y - UP * np.dot(Y, UP)) * lying) if lying else unit(Z - UP * np.dot(Z, UP))
    a = {"root": {"pitch": deg(math.atan2(np.dot(Y, heading), np.dot(Y, UP))), "roll": deg(math.asin(max(-1, min(1, float(np.dot(X, UP)))))),
                  "yaw": deg(math.atan2(heading[0], heading[2]))}}
    # the shoulder line against the hip line: trunk twist and side bend
    S = unit(P[L_SH] - P[R_SH])
    a["spine"] = {"rotation": deg(math.atan2(np.dot(S, Z), np.dot(S, X))) * -1, "lateral": deg(math.asin(max(-1, min(1, float(np.dot(S, Y)))))) * -1}
    for side, sgn, sh, el, wr, hip, knee, ank, heel, toe in (("l", 1, L_SH, L_EL, L_WR, L_HIP, L_KNEE, L_ANK, L_HEEL, L_TOE), ("r", -1, R_SH, R_EL, R_WR, R_HIP, R_KNEE, R_ANK, R_HEEL, R_TOE)):
        u, f = unit(P[el] - P[sh]), unit(P[wr] - P[el])
        ux, uy, uz = np.dot(u, X), np.dot(u, Y), np.dot(u, Z)
        elev = deg(math.acos(max(-1, min(1, -uy))))
        plane = deg(math.atan2(uz, sgn * ux)) if elev > 8 else 90.0       # a hanging arm has no plane; forward is the calm default
        elbow = angle(u, f)
        # twist of the upper arm: with rotation 0 a bent forearm swings forward
        rot = 0.0
        if elbow > 25:
            ref = Z - u * np.dot(Z, u)
            if np.linalg.norm(ref) < 0.3: ref = Y - u * np.dot(Y, u)       # arm pointing straight ahead: "up" is the reference
            fp = f - u * np.dot(f, u)
            if np.linalg.norm(fp) > 1e-6:
                ref, fp = unit(ref), unit(fp)
                rot = sgn * deg(math.atan2(np.dot(np.cross(ref, fp), u), np.dot(ref, fp)))
        a[f"shoulder_{side}"] = {"plane": plane, "elevation": elev, "rotation": rot}
        a[f"elbow_{side}"] = {"flexion": elbow}
        t, s = unit(P[knee] - P[hip]), unit(P[ank] - P[knee])
        tx, ty, tz = np.dot(t, X), np.dot(t, Y), np.dot(t, Z)
        a[f"hip_{side}"] = {"flexion": deg(math.atan2(tz, -ty)), "abduction": deg(math.atan2(sgn * tx, math.hypot(ty, tz)))}
        a[f"knee_{side}"] = {"flexion": angle(t, s)}
        a[f"ankle_{side}"] = {"dorsiflexion": 90.0 - angle(-s, P[toe] - P[heel])}
    return a


def flatten(a): return {f"{j}.{d}": v for j, dofs in a.items() for d, v in dofs.items()}


def unwrap_and_smooth(series, fps):
    """Angles that live on a circle are unwrapped; everything gets a short moving average."""
    x = np.array(series, dtype=float)
    x = np.degrees(np.unwrap(np.radians(x)))
    k = max(3, int(round(fps * 0.18)) | 1)
    pad = np.pad(x, (k // 2, k // 2), mode="edge")
    return np.convolve(pad, np.ones(k) / k, mode="valid")


def one_cycle(M, fps):
    """Start and end frame of one repetition: from the calmest early frame to the later frame that
    looks most like it, at least 1.2 s on. Returns the whole clip when nothing repeats."""
    n = len(M)
    if n < fps * 1.6: return 0, n - 1
    move = M[:, M.std(axis=0) > 6]                      # the joints that actually move
    if move.shape[1] == 0: return 0, n - 1
    d0 = np.linalg.norm(move - move[0], axis=1)
    amp = d0.max()
    if amp < 15: return 0, n - 1
    lo = int(fps * 1.2)
    # the first time the pose comes back near the start after having left it
    left = np.argmax(d0 > 0.6 * amp)
    cand = [i for i in range(max(lo, left + 1), n) if d0[i] < 0.22 * amp]
    if not cand: return 0, n - 1
    end = cand[0]
    while end + 1 < n and d0[end + 1] <= d0[end]: end += 1
    return 0, end


def main():
    src, out = sys.argv[1], arg("out")
    frames, fps = read_frames(src)
    if len(frames) < 4: sys.exit("too few frames")
    lms, vis = landmarks(frames)
    found = [i for i, p in enumerate(lms) if p is not None]
    if len(found) < 0.6 * len(frames): sys.exit(f"a person was found in only {len(found)} of {len(frames)} frames")
    for i in range(len(lms)):                            # bridge the few frames without a detection
        if lms[i] is None: lms[i] = lms[min(found, key=lambda j: abs(j - i))]
    # posture for the whole clip: a trunk nearer the floor than upright, chest down or chest up
    ups = [float(np.dot(unit((P[L_SH] + P[R_SH]) / 2 - (P[L_HIP] + P[R_HIP]) / 2), UP)) for P in lms]
    chest = [float(np.dot(np.cross(unit(P[L_HIP] - P[R_HIP]), unit((P[L_SH] + P[R_SH]) / 2 - (P[L_HIP] + P[R_HIP]) / 2)), UP)) for P in lms]
    lying = 0 if abs(np.median(ups)) > 0.6 else (1 if np.median(chest) < 0 else -1)
    per = [flatten(frame_angles(P, lying)) for P in lms]
    keys = sorted(per[0])
    M = np.stack([unwrap_and_smooth([f[k] for f in per], fps) for k in keys], axis=1)
    M -= 360.0 * np.round(np.median(M, axis=0) / 360.0)        # unwrapping can leave a whole turn behind
    col = {k: i for i, k in enumerate(keys)}
    # Depth is what one camera sees worst, and it hits the two sides differently. Most exercises
    # move both sides together: where they do, each side takes the average of the pair.
    def mirrored():
        pairs = [(k, k.replace("_l.", "_r.")) for k in keys if "_l." in k and not k.endswith("rotation")]
        movers = [(l, r) for l, r in pairs if M[:, col[l]].std() > 7 or M[:, col[r]].std() > 7]
        if not movers: return True
        corr = [np.corrcoef(M[:, col[l]], M[:, col[r]])[0, 1] for l, r in movers if M[:, col[l]].std() > 3 and M[:, col[r]].std() > 3]
        return bool(corr) and float(np.median(corr)) > 0.55
    bilateral = mirrored()
    if bilateral:
        for k in keys:
            if "_l." in k:
                r = k.replace("_l.", "_r."); m = (M[:, col[k]] + M[:, col[r]]) / 2; M[:, col[k]] = m; M[:, col[r]] = m
        for k in ("root.yaw", "root.roll", "spine.rotation", "spine.lateral"): M[:, col[k]] *= 0.35     # a symmetric move has no reason to turn or tip
    LIMITS = {"shoulder.rotation": (-100, 88), "ankle.dorsiflexion": (-45, 28), "knee.flexion": (0, 150), "elbow.flexion": (0, 150), "hip.flexion": (-25, 130), "hip.abduction": (-25, 60), "shoulder.elevation": (0, 178)}
    for k in keys:
        lim = LIMITS.get(k.split(".")[0].rsplit("_", 1)[0] + "." + k.split(".")[1])
        if lim: M[:, col[k]] = np.clip(M[:, col[k]], *lim)
    a, b = one_cycle(M, fps)
    M = M[a:b + 1]; n = len(M); duration = (n - 1) / fps
    yaw0 = M[0, col["root.yaw"]]
    M[:, col["root.yaw"]] -= yaw0                        # the camera's direction is not part of the exercise

    # posture decides the contacts: upright with the feet lowest means the feet carry the body
    P0 = lms[a]; pitch0 = M[0, col["root.pitch"]]
    lowest = min(P0[:, 1]); feet_low = max(P0[L_HEEL][1], P0[R_HEEL][1], P0[L_TOE][1], P0[R_TOE][1]) - lowest < 0.12
    standing = lying == 0 and abs(pitch0) < 70 and feet_low
    hands_low = max(P0[L_WR][1], P0[R_WR][1]) - lowest < 0.2
    if standing: pins = [{"effector": "foot", "orientation": "flat"}]
    elif lying == 1 and hands_low: pins = [{"effector": "toes"}, {"effector": "hand", "orientation": "flat"}]     # push-up and plank: toes carry, hands rest
    else: pins = []

    nk = max(4, min(int(arg("keys", 16)), n))
    idx = sorted(set(int(round(i * (n - 1) / (nk - 1))) for i in range(nk)))
    sym = lambda j: all(np.max(np.abs(M[:, col[f"{j}_l.{d}"]] - M[:, col[f"{j}_r.{d}"]])) < 14 for d in ("flexion",) if f"{j}_l.{d}" in col)
    keyframes = []
    for i in idx:
        pose = {}
        for k in keys:
            j, d = k.split(".")
            if j == "root" and d == "yaw" and abs(M[:, col[k]]).max() < 6: continue
            if j == "root" and d == "roll" and abs(M[:, col[k]]).max() < 6: continue
            if j == "spine" and abs(M[:, col[k]]).max() < 7: continue
            pose.setdefault(j, {})[d] = round(float(M[i, col[k]]), 1)
        keyframes.append({"time": round(i / fps, 3), "ease": "linear", "pose": pose})
    keyframes[-1]["pose"] = json.loads(json.dumps(keyframes[0]["pose"]))    # a loop ends where it starts
    name = arg("name") or pathlib.Path(src).stem.replace("_", " ")
    doc = {"name": name, "description": f"{name}, converted from video. Equipment, grips and muscle roles still have to be added.",
           "meta": {**({"opengym_id": arg("id")} if arg("id") else {}), "source": "video", "source_file": pathlib.Path(src).name},
           "loop": True, "duration": round(duration, 3), "base_pose": {"fingers": {"curl": 15}}, "pins": pins,
           "muscles": {"primary": [], "secondary": [], "stabilizers": []}, "keyframes": keyframes}
    if out: pathlib.Path(out).write_text(json.dumps(doc, indent=1) + "\n")
    report = {"frames": len(frames), "fps": round(fps, 2), "person_found_in": len(found), "cycle_frames": [int(a), int(b)], "duration": round(duration, 2),
              "keyframes": len(keyframes), "posture": "upright" if lying == 0 else "face down" if lying == 1 else "on the back", "both_sides_together": bool(bilateral), "standing": bool(standing), "pins": [p["effector"] for p in pins],
              "range": {k: [round(float(M[:, col[k]].min()), 1), round(float(M[:, col[k]].max()), 1)] for k in keys if M[:, col[k]].max() - M[:, col[k]].min() > 12}}
    if arg("report"): pathlib.Path(arg("report")).write_text(json.dumps(report, indent=1))
    print(json.dumps(report))


if __name__ == "__main__":
    main()
