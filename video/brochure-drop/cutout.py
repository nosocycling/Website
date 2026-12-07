"""Cut the table out of a frame shot on the even grey studio background.

Everything that differs clearly from the background (table, magazines, cup, the falling brochure) becomes solid;
holes inside it are filled, so grey parts of a cover never turn see-through. Outside the object, pixels darker
than the background become a semi-transparent shadow, so the table still stands on the page.

Usage:
  python cutout.py <in.png> <out.webp|png>          one picture
  python cutout.py --dir <in_dir> <out_dir>           all frames of a folder (keeps the names, writes .webp)
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SHADOW_RGB = np.array([28, 22, 16], float)  # warm near-black, like a real shadow on paper


def background_map(rgb):
    """Smooth model of the studio background: estimated from pixels near the frame border colour, then blurred/filled."""
    h, w, _ = rgb.shape
    border = np.concatenate([rgb[:8].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)])
    ref = np.median(border, axis=0)
    lum = rgb.mean(axis=2)
    # same neutral colour as the studio (any brightness close to it): real background only
    hue = np.linalg.norm(rgb / np.maximum(lum, 1)[..., None] - ref / ref.mean(), axis=2)
    near = (hue < 0.03) & (np.abs(lum - ref.mean()) < 22)
    small = 8
    hs, ws = h // small, w // small
    acc = np.zeros((hs, ws, 3)); cnt = np.zeros((hs, ws))
    ys, xs = np.nonzero(near)
    np.add.at(acc, (np.minimum(ys // small, hs - 1), np.minimum(xs // small, ws - 1)), rgb[ys, xs])
    np.add.at(cnt, (np.minimum(ys // small, hs - 1), np.minimum(xs // small, ws - 1)), 1)
    have = cnt > 4
    if not have.any():
        return None
    grid = np.where(have[..., None], acc / np.maximum(cnt, 1)[..., None], 0)
    # fill cells without background (under the table) from the nearest known cell, then smooth
    idx = ndi.distance_transform_edt(~have, return_distances=False, return_indices=True)
    grid = grid[idx[0], idx[1]]
    grid = np.stack([ndi.gaussian_filter(grid[..., c], 6) for c in range(3)], axis=2)
    # the studio is neutral: keep only its brightness, with the border's colour
    grid = grid.mean(axis=2, keepdims=True) * (ref / ref.mean())
    return np.asarray(Image.fromarray(grid.clip(0, 255).astype("uint8")).resize((w, h), Image.BILINEAR), float)


def cut(img):
    rgb = np.asarray(img.convert("RGB"), float)
    h, w, _ = rgb.shape
    bg = background_map(rgb)
    if bg is None:  # no background left in the frame (camera right above the table)
        return Image.fromarray(np.dstack([rgb, np.full((h, w), 255.0)]).astype("uint8"), "RGBA")
    lum, bgl = rgb.mean(axis=2), bg.mean(axis=2)
    # colour difference after removing brightness: shadows only change brightness, objects change colour
    chroma = np.linalg.norm(rgb / np.maximum(lum, 1)[..., None] - bg / np.maximum(bgl, 1)[..., None], axis=2)
    diff = np.linalg.norm(rgb - bg, axis=2)
    # strong colour, brighter than the studio, or very different and not just darker
    obj = (chroma > 0.12) | (lum > bgl + 14) | ((diff > 95) & (chroma > 0.07))
    obj = ndi.binary_opening(obj, iterations=1)
    obj = ndi.binary_closing(obj, iterations=4)
    obj = ndi.binary_fill_holes(obj)
    lab, n = ndi.label(obj)
    if n:
        sizes = ndi.sum(obj, lab, range(1, n + 1))
        obj = np.isin(lab, 1 + np.nonzero(sizes > h * w * 0.002)[0])
    obj = ndi.binary_fill_holes(obj)
    # soft 1.5 px edge
    a_obj = ndi.gaussian_filter(obj.astype(float), 0.9)
    a_obj = np.clip((a_obj - 0.1) / 0.8, 0, 1)
    # shadow outside the object: how much darker than the background
    a_sh = np.clip((bgl - lum) / np.maximum(bgl - SHADOW_RGB.mean(), 1), 0, 1)
    a_sh = ndi.gaussian_filter(a_sh, 1.0) * 0.95
    alpha = np.maximum(a_obj, a_sh * (1 - a_obj))
    color = rgb * a_obj[..., None] + SHADOW_RGB * (a_sh * (1 - a_obj))[..., None]
    color = color / np.maximum(alpha, 1e-3)[..., None]
    out = np.dstack([color.clip(0, 255), alpha * 255])
    return Image.fromarray(out.astype("uint8"), "RGBA")


if __name__ == "__main__":
    if sys.argv[1] == "--dir":
        src, dst = Path(sys.argv[2]), Path(sys.argv[3])
        dst.mkdir(parents=True, exist_ok=True)
        files = sorted(p for p in src.iterdir() if p.suffix.lower() in {".png", ".jpg", ".webp"})
        for i, p in enumerate(files):
            cut(Image.open(p)).save(dst / (p.stem + ".webp"), quality=80, alpha_quality=90, method=4)
            if i % 20 == 0:
                print(f"{i + 1}/{len(files)}", flush=True)
    else:
        out = cut(Image.open(sys.argv[1]))
        kw = {"quality": 85, "alpha_quality": 90} if sys.argv[2].endswith(".webp") else {}
        out.save(sys.argv[2], **kw)
        print(sys.argv[2], out.size)
