"""Cut the riders out of the shooting photos and give them a white die-cut sticker edge.

usage: python scripts/cutout_friends.py <out_dir> <photo> [<photo> ...]
writes <out_dir>/friend-1.webp, friend-2.webp, ... (transparent, trimmed, 900 px tall)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove
from scipy import ndimage

HEIGHT = 900
EDGE = 14  # white sticker edge in px at the final size


def keep_main(alpha: np.ndarray) -> np.ndarray:
    """Drop small loose bits (stray background blobs), keep the big connected shapes."""
    lab, n = ndimage.label(alpha > 40)
    if n <= 1:
        return alpha
    sizes = ndimage.sum(np.ones_like(alpha), lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool)
    keep[1:] = sizes >= sizes.max() * 0.08
    return np.where(keep[lab], alpha, 0).astype(np.uint8)


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    session = new_session("isnet-general-use")
    for i, src in enumerate(sys.argv[2:], 1):
        img = Image.open(src).convert("RGB")
        cut = remove(img, session=session, post_process_mask=True)
        a = keep_main(np.array(cut.split()[-1]))
        ys, xs = np.nonzero(a > 40)
        box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
        rgb = img.crop(box)
        alpha = Image.fromarray(a).crop(box)
        scale = (HEIGHT - 2 * EDGE) / rgb.height
        size = (round(rgb.width * scale), HEIGHT - 2 * EDGE)
        rgb, alpha = rgb.resize(size, Image.LANCZOS), alpha.resize(size, Image.LANCZOS)

        # canvas with room for the edge
        W, H = size[0] + 2 * EDGE, size[1] + 2 * EDGE
        a_full = Image.new("L", (W, H), 0)
        a_full.paste(alpha, (EDGE, EDGE))
        # white edge: the cut shape grown by EDGE px, slightly rounded
        grown = ndimage.binary_dilation(np.array(a_full) > 110, iterations=EDGE)
        grown = ndimage.binary_closing(grown, iterations=6)
        edge = Image.fromarray((grown * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))

        canvas = Image.new("RGBA", (W, H), (255, 255, 255, 0))
        canvas.putalpha(edge)
        photo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        photo.paste(rgb, (EDGE, EDGE))
        photo.putalpha(a_full)
        canvas = Image.alpha_composite(canvas, photo)
        dst = out / f"friend-{i}.webp"
        canvas.save(dst, "WEBP", quality=86, method=6)
        print(dst, canvas.size)


if __name__ == "__main__":
    main()
