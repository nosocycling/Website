"""Build the riding sticker for the "become a friend" section.

Inputs (video/rider-sticker/elements), all on the same 1536x1024 framing:
  legs-2/4/8/10.png  rider + bike without wheels, 4 pedal positions (crank of the near leg at 2, 4, 8, 10 o'clock)
  bike-only.png      the bare bike (no rider, no wheels)
  wheel.png          one wheel, side view
The generated frames draw both legs in front of the frame, so every frame is split into layers (back to front):
  far-N    the far leg (+ the white sticker edge of the whole rider)  - behind wheels and frame
  wheel    two spinning wheels with see-through spokes
  bike-N   the bare bike, only where the far leg was cut out, so the frame covers the far leg
  rider-N  everything else (rider, near leg, bike)
Writes public/friends/rider/{far,bike,rider}-0..3.webp, wheel.webp and rider.json.

usage: python scripts/build_rider_sticker.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from rembg import new_session, remove
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "video/rider-sticker/elements"
OUT = ROOT / "public/friends/rider"
FRAMES = ["legs-2", "legs-4", "legs-8", "legs-10"]
# measured on side-a.png (the same framing with wheels)
REAR, FRONT, TYRE_R = (486, 764), (1041, 764), 180
BOX = (290, 64, 1242, 966)  # crop: whole bike incl. wheels plus room for the edge
EDGE = 9

# outline of the far leg (only from the top tube down, plus its crank) per frame, picked on 2x grid crops of the
# area x 440..1000, y 400..900: source = (440 + gx / 2, 400 + gy / 2)
FAR_LEG = {
    "legs-2": [(360, 300), (515, 300), (535, 400), (525, 470), (480, 560), (430, 640), (370, 700), (345, 715),
               (335, 790), (440, 830), (500, 800), (515, 840), (430, 905), (375, 950), (265, 950), (170, 885),
               (175, 800), (225, 765), (262, 690), (298, 600), (330, 520), (370, 440), (385, 380)],
    "legs-4": [(430, 330), (548, 330), (562, 370), (515, 440), (500, 520), (480, 600), (500, 680), (540, 740),
               (520, 790), (470, 780), (420, 720), (330, 705), (298, 620), (298, 540), (340, 490), (380, 470),
               (410, 420)],
    "legs-8": [(640, 270), (775, 270), (765, 470), (810, 520), (865, 585), (860, 620), (790, 650), (720, 690),
               (640, 730), (590, 730), (580, 690), (650, 650), (720, 620), (640, 590), (620, 540), (640, 480),
               (655, 360)],
    "legs-10": [(550, 400), (690, 340), (702, 380), (690, 470), (680, 560), (690, 650), (710, 780), (790, 800),
                (855, 870), (852, 925), (760, 952), (690, 948), (620, 905), (600, 850), (610, 800), (590, 700),
                (560, 600), (550, 480)],
}


def poly_mask(points, size) -> np.ndarray:
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon([(440 + x / 2, 400 + y / 2) for x, y in points], fill=255)
    return np.array(m.filter(ImageFilter.GaussianBlur(1.5))) / 255.0


def cut(session, img: Image.Image) -> np.ndarray:
    a = np.array(remove(img, session=session, post_process_mask=True).split()[-1]).astype(np.float32)
    lab, n = ndimage.label(a > 30)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(a), lab, range(1, n + 1))
        keep = np.zeros(n + 1, bool)
        keep[1:] = sizes >= 400
        a = np.where(keep[lab], a, 0)
    return a / 255.0


def layer(rgb: Image.Image, alpha: np.ndarray) -> Image.Image:
    out = rgb.convert("RGBA")
    out.putalpha(Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8)))
    return out.crop(BOX)


def save(im: Image.Image, name: str):
    im.save(OUT / name, "WEBP", quality=88, method=6)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("body-*.webp"):
        old.unlink()
    session = new_session("isnet-general-use")
    size = (1536, 1024)
    yy, xx = np.mgrid[0 : size[1], 0 : size[0]]
    wheels = (np.hypot(xx - REAR[0], yy - REAR[1]) <= TYRE_R) | (np.hypot(xx - FRONT[0], yy - FRONT[1]) <= TYRE_R)

    bike = Image.open(SRC / "bike-only.png").convert("RGB")
    bike_a = cut(session, bike)
    # the white frame tubes of the bare bike: the background removal loses parts of the white frame in some frames,
    # so those pixels are made solid again in every frame (the cranks of the bare bike sit elsewhere: dark, left out)
    tubes = bike_a * np.clip((np.array(bike.convert("L")).astype(np.float32) - 150) / 40, 0, 1)
    tubes = ndimage.grey_erosion(tubes, size=(3, 3))
    lab, n = ndimage.label(tubes > 0.5)  # only the big pieces (frame, fork), not the bright bits of a pedal
    sizes = ndimage.sum(np.ones_like(tubes), lab, range(1, n + 1))
    tubes = np.where(np.isin(lab, 1 + np.flatnonzero(sizes >= 3000)), tubes, 0)

    for i, name in enumerate(FRAMES):
        img = Image.open(SRC / f"{name}.png").convert("RGB")
        a = np.maximum(cut(session, img), tubes)
        p = poly_mask(FAR_LEG[name], size)

        # white die-cut edge around rider, bike and wheels, at the very back
        sil = ndimage.binary_dilation((a > 0.43) | wheels, iterations=EDGE)
        sil = ndimage.binary_fill_holes(ndimage.binary_closing(sil, iterations=5))
        edge = np.array(Image.fromarray((sil * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))) / 255.0
        back = Image.new("RGBA", size, (255, 255, 255, 0))
        back.putalpha(Image.fromarray((edge * 255).astype(np.uint8)))
        # the bare bike only where the far leg was, a little wider so the tubes close cleanly
        grow = ndimage.grey_dilation(p, size=(9, 9))
        # the far leg reaches a little under the rider layer, so there is no light seam where the two meet
        far = Image.alpha_composite(back, _full(img, a * grow))
        save(far.crop(BOX), f"far-{i}.webp")

        solid = np.clip(np.maximum(bike_a, tubes) * 1.6, 0, 1)  # the tubes must fully cover the leg behind them
        save(layer(bike, solid * grow), f"bike-{i}.webp")
        save(layer(img, a * (1 - p)), f"rider-{i}.webp")

    # the wheel: see-through between the spokes, colours un-mixed from the white background
    w = Image.open(SRC / "wheel.png").convert("RGB")
    d = np.array(w.convert("L")) < 200
    ys, xs = np.nonzero(d)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    r = ((xs.max() - xs.min()) + (ys.max() - ys.min())) / 4
    w = w.crop((round(cx - r), round(cy - r), round(cx + r), round(cy + r))).resize((2 * TYRE_R, 2 * TYRE_R), Image.LANCZOS)
    rgb = np.array(w).astype(np.float32)
    lum = rgb.mean(axis=2)
    alpha = np.clip((248 - lum) / 70, 0, 1)
    wy, wx = np.mgrid[0 : 2 * TYRE_R, 0 : 2 * TYRE_R]
    alpha *= np.clip(TYRE_R + 0.5 - np.hypot(wx - TYRE_R + 0.5, wy - TYRE_R + 0.5), 0, 1)
    safe = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.clip((rgb - (1 - alpha[..., None]) * 255) / safe, 0, 255)
    wheel = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")
    save(wheel, "wheel.webp")

    meta = {
        "width": BOX[2] - BOX[0],
        "height": BOX[3] - BOX[1],
        "frames": len(FRAMES),
        "wheelSize": 2 * TYRE_R,
        "rear": [REAR[0] - BOX[0], REAR[1] - BOX[1]],
        "front": [FRONT[0] - BOX[0], FRONT[1] - BOX[1]],
    }
    (OUT / "rider.json").write_text(json.dumps(meta, indent=2))
    print(meta)


def _full(rgb: Image.Image, alpha: np.ndarray) -> Image.Image:
    out = rgb.convert("RGBA")
    out.putalpha(Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8)))
    return out


if __name__ == "__main__":
    main()
