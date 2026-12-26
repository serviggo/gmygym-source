"""Writes glyphs.json: the wordmark and the lines set in the logo files, outlined from Archivo
(wdth 112; 800 and 400 weights), so no logo file depends on an installed font.

Usage: python build_glyphs.py      (needs `pip install fonttools`; run it again only when a string
                                    below changes, then build_brand.py)
Each entry is an SVG path on a 1000-unit em, y down, the baseline at 0, letters spaced -10 units
as the wordmark is set. build_brand.py places them.
"""
import json, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = pathlib.Path(__file__).resolve().parent
STRINGS = ["gmy", "gym", "gmygym", ".com", "See the muscle. Do the rep.", "Say it like Jimmy Gym."]
WEIGHTS = {"bold": 800, "light": 400}
TRACK = -10

def outline(font, text):
    gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]
    pen, bounds, x = SVGPathPen(gs), BoundsPen(gs), 0
    for i, ch in enumerate(text):
        name = cmap[ord(ch)]
        for p in (pen, bounds): gs[name].draw(TransformPen(p, (1, 0, 0, -1, x, 0)))
        x += hmtx[name][0] + (TRACK if i < len(text) - 1 else 0)
    return {"d": pen.getCommands(), "adv": round(x), "bounds": list(bounds.bounds)}

def main():
    out = {}
    for label, wght in WEIGHTS.items():
        font = instantiateVariableFont(TTFont(HERE / "fonts/Archivo.ttf"), {"wght": wght, "wdth": 112})
        for s in STRINGS: out[f"{label}:{s}"] = outline(font, s)
        os2 = font["OS/2"]
        out[f"{label}:meta"] = {"upm": font["head"].unitsPerEm, "xh": os2.sxHeight, "cap": os2.sCapHeight}
    (HERE / "glyphs.json").write_text(json.dumps(out))
    print(f"wrote {len(out)} glyph runs")

if __name__ == "__main__":
    main()
