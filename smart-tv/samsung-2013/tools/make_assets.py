#!/usr/bin/env python3
"""Generate the PNG assets for the TRILORA Samsung 2013 TV app.

Usage:  python3 tools/make_assets.py /path/to/DejaVuSans-Bold.ttf
Requires Pillow (pip install pillow). The generated PNGs are committed, so
you only need to run this script when you want to change the artwork.
"""
import sys
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "images")
FONT_PATH = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
os.makedirs(IMG, exist_ok=True)

LIME = (168, 230, 0, 255)
PINK = (255, 62, 165, 255)
YELLOW = (255, 210, 60, 255)
CYAN = (102, 220, 255, 255)
NAVY = (7, 26, 44, 255)
TEAL = (18, 60, 88, 255)


def font(size):
    return ImageFont.truetype(FONT_PATH, size)


def make_logo():
    """Colourful lowercase wordmark: tri (lime) + lo (pink) + ra (yellow)."""
    w, h = 1072, 352  # 2x of 536x176
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = font(190)
    parts = [("tri", LIME), ("lo", PINK), ("ra", YELLOW)]
    total = sum(d.textlength(t, font=f) for t, _ in parts)
    x = (w - total) / 2
    y = 96
    # soft drop shadow
    for t, _ in parts:
        d.text((x + 6, y + 8), t, font=f, fill=(3, 12, 22, 180), stroke_width=16, stroke_fill=(3, 12, 22, 180))
        x += d.textlength(t, font=f)
    x = (w - total) / 2
    for t, color in parts:
        d.text((x, y), t, font=f, fill=color, stroke_width=14, stroke_fill=NAVY)
        x += d.textlength(t, font=f)
    # little TV badge on the right
    bx, by, bw, bh = w - 232, 40, 210, 126
    d.rounded_rectangle([bx, by, bx + bw, by + bh], radius=28, fill=NAVY, outline=LIME, width=10)
    d.rounded_rectangle([bx + 24, by + 20, bx + bw - 24, by + bh - 34], radius=12, fill=PINK)
    d.rectangle([bx + 86, by + bh - 20, bx + bw - 86, by + bh], fill=NAVY)
    d.text((bx + 46, by + 26), "TV", font=font(64), fill=YELLOW)
    # three colour dots above the word
    for i, c in enumerate([PINK, YELLOW, LIME]):
        d.ellipse([120 + i * 54, 26, 156 + i * 54, 62], fill=c, outline=NAVY, width=6)
    img.resize((536, 176), Image.LANCZOS).save(os.path.join(IMG, "logo.png"))


def make_mascot():
    """Green cartoon mascot, inspired by the old TV app mascot position."""
    w, h = 384, 352  # 2x of 192x176
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # antennae
    d.line([(140, 96), (96, 34)], fill=(7, 26, 44, 255), width=18)
    d.line([(244, 96), (292, 34)], fill=(7, 26, 44, 255), width=18)
    d.ellipse([72, 10, 120, 58], fill=PINK, outline=NAVY, width=8)
    d.ellipse([268, 10, 316, 58], fill=YELLOW, outline=NAVY, width=8)
    # body
    d.ellipse([52, 78, 332, 330], fill=(126, 211, 33, 255), outline=NAVY, width=14)
    d.ellipse([96, 112, 288, 250], fill=(160, 232, 70, 255))
    # eyes
    d.ellipse([116, 130, 180, 204], fill=(255, 255, 255, 255), outline=NAVY, width=10)
    d.ellipse([204, 130, 268, 204], fill=(255, 255, 255, 255), outline=NAVY, width=10)
    d.ellipse([138, 154, 170, 190], fill=NAVY)
    d.ellipse([214, 154, 246, 190], fill=NAVY)
    # smile
    d.arc([126, 196, 258, 292], 20, 160, fill=NAVY, width=14)
    # cheeks
    d.ellipse([84, 214, 116, 240], fill=(255, 120, 180, 220))
    d.ellipse([268, 214, 300, 240], fill=(255, 120, 180, 220))
    img.resize((192, 176), Image.LANCZOS).save(os.path.join(IMG, "mascot.png"))


def make_placeholder():
    w, h = 640, 392
    img = Image.new("RGBA", (w, h), NAVY)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([14, 14, w - 14, h - 14], radius=18, outline=(31, 96, 136, 255), width=6)
    for i, (t, c) in enumerate([("tri", LIME), ("lo", PINK), ("ra", YELLOW)]):
        pass
    f = font(92)
    total = sum(d.textlength(t, font=f) for t, _ in [("tri", 0), ("lo", 0), ("ra", 0)])
    x = (w - total) / 2
    for t, c in [("tri", LIME), ("lo", PINK), ("ra", YELLOW)]:
        d.text((x, 128), t, font=f, fill=c)
        x += d.textlength(t, font=f)
    d.text((w / 2, 262), "TRILORA TV", font=font(34), fill=CYAN, anchor="mm")
    img.save(os.path.join(IMG, "placeholder.png"))


def make_icon(size, filename):
    w = h = size * 4
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([10, 10, w - 10, h - 10], radius=int(w * 0.18), fill=NAVY, outline=LIME, width=max(8, w // 22))
    # three colour bars like a mini logo
    f = font(int(h * 0.47))
    total = sum(d.textlength(t, font=f) for t in ["tri", "lo", "ra"])
    x = (w - total) / 2
    for t, c in [("tri", LIME), ("lo", PINK), ("ra", YELLOW)]:
        d.text((x, h * 0.2), t, font=f, fill=c)
        x += d.textlength(t, font=f)
    d.text((w / 2, h * 0.78), "TV", font=font(int(h * 0.24)), fill=CYAN, anchor="mm")
    img.resize((size, size), Image.LANCZOS).save(os.path.join(IMG, filename))


make_logo()
make_mascot()
make_placeholder()
make_icon(106, "icon_106x87.png")
make_icon(115, "icon_115x95.png")
make_icon(85, "icon_85x70.png")
make_icon(95, "icon_95x78.png")
print("Assets written to", IMG)
