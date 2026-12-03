#!/usr/bin/env python3
"""Build the hosted LP sign-in email assets from the live site brand.

Produces:
  public/email/grain.png  — seamless 256px tile of the light-mode machine
                            static, baked onto #e3e5e0 so clients don't need
                            CSS opacity or background-size.
  public/email/logo.png   — transparent 2x lockup (ink symbol + Reference 02
                            lettering) at the site's 50px / 9px / 160px rhythm.

Requires: Pillow, cairosvg
"""

from __future__ import annotations

from io import BytesIO
from pathlib import Path

import cairosvg
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "email"
BG = (227, 229, 224, 255)  # --cog-bg #e3e5e0

TILE = 256
FINE_OPACITY = 0.07
COARSE_OPACITY = 0.032

SYMBOL_W = 50
GAP = 9
LETTER_W = 160
SCALE = 2
PAD = 4


def with_opacity(im: Image.Image, op: float) -> Image.Image:
    r, g, b, a = im.split()
    a = a.point(lambda p, o=op: int(p * o))
    return Image.merge("RGBA", (r, g, b, a))


def build_grain() -> Image.Image:
    fine = Image.open(ROOT / "public/brand/identity/static-fine.png").convert("RGBA")
    coarse = Image.open(ROOT / "public/brand/identity/static-coarse.png").convert("RGBA")
    # Resize each plate to the tile so the result repeats without a seam.
    # NEAREST keeps the site's pixelated machine-static character.
    fine_s = fine.resize((TILE, TILE), Image.Resampling.NEAREST)
    coarse_s = coarse.resize((TILE, TILE), Image.Resampling.NEAREST)
    base = Image.new("RGBA", (TILE, TILE), BG)
    base = Image.alpha_composite(base, with_opacity(fine_s, FINE_OPACITY))
    base = Image.alpha_composite(base, with_opacity(coarse_s, COARSE_OPACITY))
    return base.convert("RGB").quantize(
        colors=32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )


def raster_svg(svg_path: Path, width: int, height: int) -> Image.Image:
    png = cairosvg.svg2png(url=str(svg_path), output_width=width, output_height=height)
    return Image.open(BytesIO(png)).convert("RGBA")


def build_logo() -> Image.Image:
    symbol_w = SYMBOL_W * SCALE
    symbol_h = round(symbol_w * 310 / 920)
    letter_w = LETTER_W * SCALE
    letter_h = round(letter_w * 320 / 2400)
    gap = GAP * SCALE

    symbol = raster_svg(ROOT / "public/brand/identity/symbol-ink.svg", symbol_w, symbol_h)
    lettering = Image.open(ROOT / "public/brand/wordmarks/wordmark-02.png").convert("RGBA")
    lettering = lettering.resize((letter_w, letter_h), Image.Resampling.LANCZOS)

    content_h = max(symbol_h, letter_h)
    width = PAD * 2 + symbol_w + gap + letter_w
    height = PAD * 2 + content_h
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    symbol_y = PAD + (content_h - symbol_h) // 2
    letter_y = PAD + (content_h - letter_h) // 2
    canvas.paste(symbol, (PAD, symbol_y), symbol)
    canvas.paste(lettering, (PAD + symbol_w + gap, letter_y), lettering)
    return canvas


def build_logo_light(logo: Image.Image) -> Image.Image:
    """Recolour the ink lockup to the site's light #e3e5e0, keeping its alpha."""
    alpha = logo.getchannel("A")
    out = Image.new("RGBA", logo.size, (227, 229, 224, 0))
    out.putalpha(alpha)
    return out


def save_png(im: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, format="PNG", optimize=True)
    print(f"{path.relative_to(ROOT)}: {im.size} {im.mode} {path.stat().st_size} bytes")


def main() -> None:
    grain = build_grain()
    save_png(grain, OUT / "grain.png")
    logo = build_logo()
    save_png(logo, OUT / "logo.png")
    save_png(build_logo_light(logo), OUT / "logo-light.png")


if __name__ == "__main__":
    main()
