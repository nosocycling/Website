"""Put the NOSO catalogue onto the empty-table photo in correct perspective (a pinhole camera fitted to the
other magazines), with page thickness, contact shadow and the room's warm light.
Usage: python make_landed_frame.py <table.png> <cover.jpg> <out.png> [--debug]
"""
import math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

table_p, cover_p, out_p = sys.argv[1:4]
img = Image.open(table_p).convert("RGB")
W, H = img.size

# camera fitted by eye to the magazines in the photo: 40° down, ~1.3 m away, 35 mm-ish
import os
ELEV = math.radians(float(os.environ.get("ELEV", 41)))
DIST = 1.32
F = float(os.environ.get("FOCAL", 1780))
CX, CY = W / 2, H * float(os.environ.get("CY", 0.47))
cam = np.array([0, -DIST * math.cos(ELEV), DIST * math.sin(ELEV)])
fwd = -cam / np.linalg.norm(cam)
right = np.cross(fwd, [0, 0, 1]); right /= np.linalg.norm(right)
up = np.cross(right, fwd)


def proj(p):
    v = np.asarray(p, float) - cam
    z = v @ fwd
    return (CX + F * (v @ right) / z, CY - F * (v @ up) / z)


# catalogue: 21 x 31.5 cm, 5 mm thick, centre of the table, rotated 8° clockwise
BW, BHt, T = 0.21, 0.315, 0.005
CENTER = np.array([float(os.environ.get("BX", 0.0)), float(os.environ.get("BY", -0.04)), 0.0])
rot = math.radians(-8)
R = np.array([[math.cos(rot), -math.sin(rot), 0], [math.sin(rot), math.cos(rot), 0], [0, 0, 1]])


def world(u, v, z):  # u: -0.5..0.5 across, v: -0.5 (near/bottom of cover) .. 0.5 (far/top)
    return CENTER + R @ np.array([u * BW, v * BHt, z])


def quad(z, du=0.0, dv=0.0):
    return [proj(world(u, v, z) + np.array([du, dv, 0])) for u, v in [(-0.5, 0.5), (0.5, 0.5), (0.5, -0.5), (-0.5, -0.5)]]


def perspective_coeffs(dst, src):
    """coefficients for PIL's PERSPECTIVE transform mapping output pixels (dst) back to input pixels (src)"""
    A, b = [], []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(b, float)).tolist()


SS = 3  # supersample for clean edges
big = img.resize((W * SS, H * SS), Image.LANCZOS)
S = lambda q: [(x * SS, y * SS) for x, y in q]

# 1) soft shadow (light from the left window → shadow falls right) and a dark contact line
for du, blur, alpha in [(0.012, 0.012, 0.45), (0.002, 0.0025, 0.6)]:
    m = Image.new("L", big.size, 0)
    ImageDraw.Draw(m).polygon(S(quad(0, du, -0.004)), fill=int(255 * alpha))
    m = m.filter(ImageFilter.GaussianBlur(blur * F * SS / DIST))
    big.paste((28, 18, 10), (0, 0), m)

# 2) page block: the near and right edges show white paper with fine page lines
top = quad(T)
bottom = quad(0)
edge = Image.new("RGB", big.size, (226, 219, 205))
for face in [(bottom[3], bottom[2], top[2], top[3]), (bottom[2], bottom[1], top[1], top[2])]:
    m = Image.new("L", big.size, 0)
    ImageDraw.Draw(m).polygon(S(face), fill=255)
    big.paste(edge, (0, 0), m)

# 3) the cover, warmed and lit like the room (brighter towards the window on the left)
cover = Image.open(cover_p).convert("RGB")
cw, ch = cover.size
light = np.linspace(1.06, 0.9, cw)[None, :, None] * np.linspace(0.97, 1.02, ch)[:, None, None]
arr = np.asarray(cover, float) * light * np.array([1.03, 1.0, 0.93])
cover = Image.fromarray(np.clip(arr, 0, 255).astype("uint8"))
cover = ImageEnhance.Contrast(cover).enhance(0.93)
coeffs = perspective_coeffs(S(top), [(0, 0), (cw, 0), (cw, ch), (0, ch)])
warped = cover.transform(big.size, Image.PERSPECTIVE, coeffs, Image.BICUBIC)
m = Image.new("L", big.size, 0)
ImageDraw.Draw(m).polygon(S(top), fill=255)
big.paste(warped, (0, 0), m)

# 4) a broad soft sheen across the glossy cover
sheen = Image.new("L", big.size, 0)
p = S(top)
ImageDraw.Draw(sheen).polygon([p[0], ((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2), ((p[3][0] + p[2][0]) / 2 - 60, (p[3][1] + p[2][1]) / 2), p[3]], fill=26)
sheen = Image.composite(sheen.filter(ImageFilter.GaussianBlur(40 * SS)), Image.new("L", big.size, 0), m)
big.paste((255, 248, 235), (0, 0), sheen)

out = big.resize((W, H), Image.LANCZOS)
# match the photo's grain
noise = np.random.default_rng(1).normal(0, 3.0, (H, W, 1))
out = Image.fromarray(np.clip(np.asarray(out, float) + noise, 0, 255).astype("uint8"))
if "--debug" in sys.argv:
    d = ImageDraw.Draw(out)
    for q in [quad(T)]:
        d.polygon(q, outline=(255, 0, 0))
out.save(out_p)
print(out_p, [tuple(round(c) for c in pt) for pt in top])
