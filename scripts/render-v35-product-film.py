from __future__ import annotations

import subprocess
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
SCENES_DIR = ROOT / "artifacts" / "v35-beta-signature" / "film-scenes"
OUTPUT_DIR = ROOT / "public" / "brand"
SOURCE_DIR = ROOT / "public" / "product-scenes"
FONT_REGULAR = Path("C:/Windows/Fonts/segoeui.ttf")
FONT_SEMIBOLD = Path("C:/Windows/Fonts/seguisb.ttf")
BG = "#08090b"
TEXT = "#f4f2ed"
MUTED = "#8e8d89"
SILVER = "#d8d4cb"

SCENES = [
    ("intro", 4, "Kryvio", "Recovery. Training. Fuel.", None),
    ("decision", 8, "Eine klare Entscheidung.", "Aus echten Signalen und deinem Check-in.", "today-titanium.png"),
    ("food", 8, "Food Scan bleibt prüfbar.", "Erkennen. Korrigieren. Erst dann speichern.", "food-scan-titanium.png"),
    ("training", 7, "Training startet mit Kontext.", "Plan, RPE und Progression unter deiner Kontrolle.", "workout-titanium.png"),
    ("outro", 3, "Kryvio", "Invite-only Closed Beta", None),
]


def font(size: int, semibold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_SEMIBOLD if semibold else FONT_REGULAR), size)


def draw_mark(draw: ImageDraw.ImageDraw, x: int, y: int, size: int) -> None:
    draw.rounded_rectangle((x, y, x + size, y + size), radius=max(4, size // 9), outline="#4b4b49", width=max(2, size // 32), fill="#101113")
    stem_x = x + int(size * 0.34)
    center_y = y + int(size * 0.5)
    width = max(3, size // 18)
    draw.line((stem_x, y + int(size * 0.23), stem_x, y + int(size * 0.77)), fill=SILVER, width=width)
    draw.line((stem_x, center_y, x + int(size * 0.72), y + int(size * 0.25)), fill=SILVER, width=width)
    draw.line((stem_x, center_y, x + int(size * 0.72), y + int(size * 0.75)), fill=SILVER, width=width)


def cover(source: Image.Image, size: tuple[int, int], focus: float = 0.5) -> Image.Image:
    target_w, target_h = size
    scale = max(target_w / source.width, target_h / source.height)
    resized = source.resize((round(source.width * scale), round(source.height * scale)), Image.Resampling.LANCZOS)
    left = max(0, min(resized.width - target_w, round((resized.width - target_w) * focus)))
    top = max(0, (resized.height - target_h) // 2)
    return resized.crop((left, top, left + target_w, top + target_h))


def render_scene(scene: tuple[str, int, str, str, str | None], size: tuple[int, int], portrait: bool) -> Image.Image:
    key, _, title, subtitle, source_name = scene
    width, height = size
    canvas = Image.new("RGB", size, BG)
    draw = ImageDraw.Draw(canvas)

    if source_name:
        source = Image.open(SOURCE_DIR / source_name).convert("RGB")
        if portrait:
            focus = {"decision": 0.56, "food": 0.46, "training": 0.45}.get(key, 0.5)
            image_box = (48, 420, width - 48, height - 300)
            product = cover(source, (image_box[2] - image_box[0], image_box[3] - image_box[1]), focus)
            canvas.paste(product, image_box[:2])
            draw.rectangle((48, 420, width - 48, 426), fill=SILVER)
            draw.text((48, 105), "KRYVIO / CLOSED BETA", font=font(24, True), fill=MUTED)
            draw.text((48, 160), title, font=font(62, True), fill=TEXT, spacing=0)
            draw.text((48, height - 225), subtitle, font=font(31), fill=MUTED)
            draw.text((48, height - 115), f"0{1 + [s[0] for s in SCENES].index(key)} / 04", font=font(22, True), fill=SILVER)
        else:
            product = cover(source, size, 0.5)
            canvas.paste(product)
            overlay = Image.new("RGBA", size, (0, 0, 0, 0))
            overlay_draw = ImageDraw.Draw(overlay)
            overlay_draw.rectangle((0, 0, width, 235), fill=(8, 9, 11, 232))
            overlay_draw.rectangle((0, height - 118, width, height), fill=(8, 9, 11, 225))
            canvas = Image.alpha_composite(canvas.convert("RGBA"), overlay).convert("RGB")
            draw = ImageDraw.Draw(canvas)
            draw.text((92, 48), "KRYVIO / CLOSED BETA", font=font(22, True), fill=MUTED)
            draw.text((92, 92), title, font=font(56, True), fill=TEXT)
            draw.text((92, 174), subtitle, font=font(27), fill=MUTED)
            draw.text((width - 205, height - 78), f"0{1 + [s[0] for s in SCENES].index(key)} / 04", font=font(20, True), fill=SILVER)
        return canvas

    mark_size = 128 if portrait else 104
    lockup_y = height // 2 - (210 if portrait else 110)
    mark_x = (width - mark_size) // 2
    draw_mark(draw, mark_x, lockup_y, mark_size)
    title_font = font(76 if portrait else 72, True)
    subtitle_font = font(30 if portrait else 28)
    title_box = draw.textbbox((0, 0), title, font=title_font)
    subtitle_box = draw.textbbox((0, 0), subtitle, font=subtitle_font)
    draw.text(((width - (title_box[2] - title_box[0])) // 2, lockup_y + mark_size + 46), title, font=title_font, fill=TEXT)
    draw.text(((width - (subtitle_box[2] - subtitle_box[0])) // 2, lockup_y + mark_size + 150), subtitle, font=subtitle_font, fill=MUTED)
    if key == "outro":
        draw.text((width // 2, height - 120), "support@kryvio.app", font=font(20, True), fill=SILVER, anchor="mm")
    return canvas


def write_video(name: str, size: tuple[int, int], portrait: bool) -> None:
    scene_paths: list[Path] = []
    for index, scene in enumerate(SCENES):
        path = SCENES_DIR / f"{name}-{index:02d}.png"
        render_scene(scene, size, portrait).save(path, optimize=True)
        scene_paths.append(path)

    command = [imageio_ffmpeg.get_ffmpeg_exe(), "-y"]
    for path, scene in zip(scene_paths, SCENES):
        command.extend(["-loop", "1", "-framerate", "24", "-t", str(scene[1]), "-i", str(path)])
    filters = []
    streams = []
    for index, scene in enumerate(SCENES):
        duration = scene[1]
        filters.append(f"[{index}:v]fps=24,format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st={duration - 0.35}:d=0.35[v{index}]")
        streams.append(f"[v{index}]")
    filters.append(f"{''.join(streams)}concat=n={len(SCENES)}:v=1:a=0[outv]")
    output = OUTPUT_DIR / f"kryvio-v35-product-film-{name}.mp4"
    command.extend(["-filter_complex", ";".join(filters), "-map", "[outv]", "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-movflags", "+faststart", "-an", str(output)])
    subprocess.run(command, check=True)


def main() -> None:
    SCENES_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    write_video("9x16", (1080, 1920), True)
    write_video("16x9", (1920, 1080), False)


if __name__ == "__main__":
    main()
