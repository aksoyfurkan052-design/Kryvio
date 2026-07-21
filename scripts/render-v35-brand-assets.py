from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
ANDROID = ROOT / "mobile" / "android" / "app" / "src" / "main" / "res"
BG = (8, 9, 11, 255)
SILVER = (216, 212, 203, 255)
LINE = (70, 70, 68, 255)


def draw_mark(canvas: Image.Image, box: tuple[int, int, int, int], framed: bool = False) -> None:
    draw = ImageDraw.Draw(canvas)
    x0, y0, x1, y1 = box
    size = min(x1 - x0, y1 - y0)
    x0 += ((x1 - x0) - size) // 2
    y0 += ((y1 - y0) - size) // 2
    x1, y1 = x0 + size, y0 + size
    if framed:
        draw.rounded_rectangle((x0, y0, x1, y1), radius=max(2, size // 22), outline=LINE, width=max(1, size // 110), fill=BG)
    stem_x = x0 + int(size * 0.34)
    center_y = y0 + int(size * 0.5)
    stroke = max(2, size // 18)
    draw.line((stem_x, y0 + int(size * 0.24), stem_x, y0 + int(size * 0.76)), fill=SILVER, width=stroke)
    draw.line((stem_x, center_y, x0 + int(size * 0.72), y0 + int(size * 0.25)), fill=SILVER, width=stroke)
    draw.line((stem_x, center_y, x0 + int(size * 0.72), y0 + int(size * 0.75)), fill=SILVER, width=stroke)


def icon(size: int, round_icon: bool = False) -> Image.Image:
    scale = 4
    image = Image.new("RGBA", (size * scale, size * scale), BG if not round_icon else (0, 0, 0, 0))
    if round_icon:
        ImageDraw.Draw(image).ellipse((0, 0, size * scale - 1, size * scale - 1), fill=BG, outline=LINE, width=max(2, size * scale // 100))
    draw_mark(image, (int(size * scale * 0.08), int(size * scale * 0.08), int(size * scale * 0.92), int(size * scale * 0.92)), framed=not round_icon)
    return image.resize((size, size), Image.Resampling.LANCZOS)


def foreground(size: int) -> Image.Image:
    scale = 4
    image = Image.new("RGBA", (size * scale, size * scale), (0, 0, 0, 0))
    draw_mark(image, (int(size * scale * 0.27), int(size * scale * 0.27), int(size * scale * 0.73), int(size * scale * 0.73)))
    return image.resize((size, size), Image.Resampling.LANCZOS)


def render_icons() -> None:
    icon(192).save(ROOT / "public" / "icon-192.png", optimize=True)
    icon(512).save(ROOT / "public" / "icon-512.png", optimize=True)
    icon(512).save(ROOT / "app" / "icon.png", optimize=True)
    densities = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    for density, size in densities.items():
        target = ANDROID / f"mipmap-{density}"
        icon(size).save(target / "ic_launcher.png", optimize=True)
        icon(size, round_icon=True).save(target / "ic_launcher_round.png", optimize=True)
        foreground(round(size * 2.25)).save(target / "ic_launcher_foreground.png", optimize=True)


def render_splashes() -> None:
    splash_paths = list(ANDROID.glob("drawable*/splash.png")) + [ANDROID / "drawable" / "splash.png"]
    for path in dict.fromkeys(splash_paths):
        if not path.exists():
            continue
        with Image.open(path) as existing:
            size = existing.size
        scale = 2
        canvas = Image.new("RGBA", (size[0] * scale, size[1] * scale), BG)
        mark_size = int(min(size) * scale * 0.15)
        cx, cy = canvas.width // 2, canvas.height // 2
        draw_mark(canvas, (cx - mark_size // 2, cy - mark_size // 2, cx + mark_size // 2, cy + mark_size // 2), framed=True)
        canvas.resize(size, Image.Resampling.LANCZOS).convert("RGB").save(path, optimize=True)


if __name__ == "__main__":
    render_icons()
    render_splashes()
