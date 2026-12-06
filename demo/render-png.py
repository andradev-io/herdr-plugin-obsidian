#!/usr/bin/env python3
"""Render captured ANSI terminal dumps to PNG screenshots (Pillow)."""
import re, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

COLS, ROWS = 120, 32
CW, CH = 10, 20         # cell size: JetBrains Mono advance at 16px is ~9.6px, use 10 to avoid overlap
BG = (13, 13, 18)
FG = (208, 208, 214)

ANSI16 = [
 (0,0,0),(205,49,49),(13,188,121),(229,229,16),(36,114,200),(188,63,188),(17,168,138),(208,208,214),
 (85,85,85),(255,106,106),(71,230,137),(245,245,90),(84,158,255),(255,131,255),(69,229,193),(255,255,255),
]

def font():
    for p in ["/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf"]:
        try: return ImageFont.truetype(p, 16)
        except OSError: pass
    return ImageFont.load_default()

def parse(line):
    """yield (char, fg, bold) tuples from one ANSI line."""
    fg, bold = FG, False
    i, out = 0, []
    while i < len(line):
        m = re.match(r"\x1b\[([0-9;]*)m", line[i:])
        if m:
            codes = m.group(1).split(";") if m.group(1) else ["0"]
            for c in codes:
                c = int(c or 0)
                if c == 0: fg, bold = FG, False
                elif c == 1: bold = True
                elif 30 <= c <= 37: fg = ANSI16[c - 30]
                elif 90 <= c <= 97: fg = ANSI16[c - 90 + 8]
            i += m.end(); continue
        out.append((line[i], fg, bold)); i += 1
    return out

def render(src, dst):
    W, H = COLS * CW, ROWS * CH
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    f = font()
    lines = Path(src).read_text().split("\n")[:ROWS]
    for y, line in enumerate(lines):
        x = 0
        for ch, color, bold in parse(line)[:COLS]:
            d.text((x * CW + 1, y * CH + 1), ch, fill=color, font=f)
            x += 1
    img.save(dst)
    print(f"rendered {dst}")

if __name__ == "__main__":
    shots = Path(sys.argv[1] if len(sys.argv) > 1 else "/plugin/demo/shots")
    for ans in sorted(shots.glob("*.ans")):
        render(ans, ans.with_suffix(".png"))
