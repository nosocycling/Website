"""Cut the two AI clips into WebP frames for the scroll player, write the manifest and the
three.js handoff images (plate + cover), all from the same pixels so nothing jumps.

Usage: python extract_frames.py <drop.mp4> <crane.mp4> <public/brochure> [width]

- every frame's studio background is normalised to exactly #ffffff (fades out once the table fills the frame)
- the first frames of the crane clip dissolve in from the drop clip's last frame (the AI clips don't meet exactly)
- the crane clip's last ~1.5 s are eased into an affine fit that puts the brochure exactly where table-scene.ts
  draws it (centred, BH of the frame high, 2:3), so its last frame is the plate the 3D scene starts from
"""
import json, shutil, subprocess, sys, tempfile
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from scipy import ndimage
from PIL import Image

FF = imageio_ffmpeg.get_ffmpeg_exe()
drop, crane, pub = sys.argv[1], sys.argv[2], Path(sys.argv[3])
W = int(sys.argv[4]) if len(sys.argv) > 4 else 1600
FPS = 24
BH, ASPECT = 0.62, 2 / 3  # must match table-scene.ts
DISSOLVE = 6  # frames (about 50 px of scrolling; longer shows both tables)
TAIL = 36  # frames


def frames(src):
    tmp = Path(tempfile.mkdtemp())
    subprocess.run([FF, "-v", "error", "-i", src, "-vf", f"fps={FPS}", str(tmp / "%04d.png")], check=True)
    out = [np.asarray(Image.open(f).convert("RGB")) for f in sorted(tmp.glob("*.png"))]
    shutil.rmtree(tmp)
    return out


def u8(a):
    return np.asarray(a).round().clip(0, 255).astype(np.uint8)


def whiten(a):
    """Scale the channels so the studio background maps to 255 and roll near-white into pure white.
    Strength follows the share of the border that is studio, so it fades out on the top-down close-up."""
    a = a.astype(np.float32)
    border = np.concatenate([a[:8].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    isbg = (border.min(1) > 185) & (border.max(1) - border.min(1) < 20)
    k = isbg.mean()
    if k < 0.02:
        return u8(a)
    bg = np.median(border[isbg], axis=0)
    a = np.clip(a * (1 + k * (255.0 / bg - 1)), 0, 255)
    lum = a.min(2, keepdims=True)
    t = np.clip((lum - 228) / (250 - 228), 0, 1)
    t = t * t * (3 - 2 * t) * min(1.0, k * 3)
    a = a * (1 - t) + 255 * t
    # studio only (grey, bright, connected to the frame edge): lift harder so the window-light stripes vanish,
    # while the table's darker contact shadow keeps its gradient
    lum = a.min(2)
    cand = (lum > 185) & (a.max(2) - lum < 16)
    lab, _ = ndimage.label(cand)
    edge_ids = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    studio = np.isin(lab, edge_ids[edge_ids > 0]).astype(np.float32)
    studio = ndimage.gaussian_filter(studio, 3) * min(1.0, k * 3)
    t2 = np.clip((lum - 188) / (236 - 188), 0, 1)
    t2 = (t2 * t2 * (3 - 2 * t2) * studio)[..., None]
    return u8(a * (1 - t2) + 255 * t2)


def find_brochure(a, guess):
    """Edges of the (upright) brochure: the strongest brightness step within +-15 px of a hand-measured
    guess (L, R, T, B in frame pixels; set BOX=... to override). Profiles run through the middle of the cover."""
    g = a.astype(np.float32).mean(2)
    L0, R0, T0, B0 = guess
    rows = g[int(T0 + (B0 - T0) * 0.15):int(B0 - (B0 - T0) * 0.15)].mean(0)
    band = lambda a0, a1: g[:, int(L0 + (R0 - L0) * a0):int(L0 + (R0 - L0) * a1)].mean(1)
    top, bottom = band(0.1, 0.45), band(0.6, 0.9)  # top: clear of the issue box; bottom: clear of the cover lines

    def edge(profile, x, r=15):
        d = np.abs(np.diff(profile[int(x) - r:int(x) + r]))
        return int(x) - r + int(np.argmax(d)) + 0.5

    return edge(rows, L0), edge(rows, R0), edge(top, T0), edge(bottom, B0)


def warp(a, s, c, w):
    """Scale by s around brochure centre c and move c to the frame centre, blended in by w (0..1)."""
    h, wd = a.shape[:2]
    sx, sy = 1 + (s[0] - 1) * w, 1 + (s[1] - 1) * w
    cx, cy = wd / 2 + (c[0] - wd / 2) * w, h / 2 + (c[1] - h / 2) * w
    P = 16
    im = Image.fromarray(np.pad(a, ((P, P), (P, P), (0, 0)), mode="edge"))
    # output (x, y) -> input ((x - W/2) / sx + cx, ...), shifted by the padding
    coeffs = (1 / sx, 0, cx - wd / 2 / sx + P, 0, 1 / sy, cy - h / 2 / sy + P)
    return np.asarray(im.transform((wd, h), Image.AFFINE, coeffs, resample=Image.BICUBIC))


def table_box(a):
    """Left, right, back and front edge of the table top (wood pixels; legs are too thin to count)."""
    f = a.astype(np.float32)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    m = (r - b > 45) & (r > g) & (g > b)
    xs = np.where(m.sum(0) > m.shape[0] * 0.05)[0]
    ys = np.where(m.sum(1) > m.shape[1] * 0.15)[0]
    return xs[0], xs[-1], ys[0], ys[-1]


def affine(a, sx, sy, tx, ty):
    """out = s * in + t"""
    im = Image.fromarray(a)
    return np.asarray(im.transform((a.shape[1], a.shape[0]), Image.AFFINE, (1 / sx, 0, -tx / sx, 0, 1 / sy, -ty / sy), resample=Image.BICUBIC, fillcolor=(255, 255, 255)))


def save(seq, d):
    shutil.rmtree(d, ignore_errors=True)
    d.mkdir(parents=True)
    for i, a in enumerate(seq):
        im = Image.fromarray(a.round().clip(0, 255).astype(np.uint8))
        im.resize((W, round(im.height * W / im.width)), Image.LANCZOS).save(d / f"{i + 1:04d}.webp", quality=80)


D = [whiten(a) for a in frames(drop)]
C = [whiten(a) for a in frames(crane)]

# soft join: the drop's last frame morphs into the moving crane shot (table outline stretched onto the
# other clip's table while they cross-fade, so the two slightly different tables don't ghost)
a0 = table_box(D[-1]); b0 = table_box(C[0])
msx = (b0[1] - b0[0]) / (a0[1] - a0[0]); msy = (b0[3] - b0[2]) / (a0[3] - a0[2])
mtx = b0[0] - msx * a0[0]; mty = b0[2] - msy * a0[2]
print(f"join: drop table {a0}, crane table {b0}")
lerp = lambda x, y, t: x + (y - x) * t
for i in range(min(DISSOLVE, len(C))):
    t = (i + 1) / (DISSOLVE + 1)
    t = t * t * (3 - 2 * t)
    A = affine(D[-1], lerp(1, msx, t), lerp(1, msy, t), lerp(0, mtx, t), lerp(0, mty, t))
    Bc = affine(C[i], lerp(1 / msx, 1, t), lerp(1 / msy, 1, t), lerp(-mtx / msx, 0, t), lerp(-mty / msy, 0, t))
    C[i] = u8(A.astype(np.float32) * (1 - t) + Bc.astype(np.float32) * t)

# lock the end onto the 3D layout
H, Wd = C[-1].shape[:2]
import os
guess = tuple(float(v) for v in os.environ.get("BOX", "724,1164,210,862").split(","))
L, R, T, B = find_brochure(C[-1], guess)
s = ((BH * H * ASPECT) / (R - L), (BH * H) / (B - T))
c = ((L + R) / 2, (T + B) / 2)
print(f"brochure in last frame: L{L} R{R} T{T} B{B}  scale {s[0]:.4f},{s[1]:.4f}  centre {c}")
n = len(C)
for i in range(max(0, n - TAIL), n):
    t = (i - (n - TAIL) + 1) / TAIL
    C[i] = warp(C[i], s, c, t * t * (3 - 2 * t))

out = pub / "frames"
save(D, out / "drop")
save(C, out / "crane")
man = {"fps": FPS, "drop": len(D), "crane": len(C)}
first = Image.open(out / "drop" / "0001.webp")
man["w"], man["h"] = first.size
(out / "manifest.json").write_text(json.dumps(man))

# handoff images straight from the last frame
last = Image.fromarray(C[-1].round().clip(0, 255).astype(np.uint8))
last.save(pub / "plate-topdown.jpg", quality=92)
bh = BH * H
bw = bh * ASPECT
box = (Wd / 2 - bw / 2, H / 2 - bh / 2, Wd / 2 + bw / 2, H / 2 + bh / 2)
last.crop(tuple(round(v) for v in box)).resize((1024, 1536), Image.LANCZOS).save(pub / "noso-cover-video.jpg", quality=92)
print(man)
