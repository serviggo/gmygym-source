"""Turns a looping animated WebP with no background into a GIF on black, for the watch app's demo
(-GmyGymWatchDemoClip, scripts/ios/mac-press-shots.sh). On a real watch the phone does this itself
(WatchBridgePlugin.swift); the demo has no phone, so the press screenshots hand it the same picture.

    uv run --with pillow python scripts/ios/webp-to-gif.py <in.loop.webp> <out.gif>
"""
import sys
from PIL import Image, ImageSequence

src, dst = sys.argv[1], sys.argv[2]
frames, durations = [], []
for f in ImageSequence.Iterator(Image.open(src)):
    rgba = f.convert("RGBA")
    ground = Image.new("RGBA", rgba.size, (0, 0, 0, 255))
    ground.alpha_composite(rgba)
    frames.append(ground.convert("RGB").convert("P", palette=Image.ADAPTIVE, colors=128))
    durations.append(f.info.get("duration", 80))
frames[0].save(dst, save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True)
print(f"{dst}: {len(frames)} frames, {sum(durations)} ms")
