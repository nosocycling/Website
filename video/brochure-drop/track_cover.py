"""Find the NOSO catalogue's four corners in every frame where it lies still on the table (the last frame of
the drop clip and every frame of the crane clip), so the website can lay the sharp cover image exactly over it.

Each frame is fitted by moving the four corners until the real cover, warped into that quad, matches the frame
best (normalised correlation, with a ring of table around the cover so the edges lock on). Every frame starts
from the previous one; the tracks are smoothed a little at the end.

Usage: python track_cover.py <frames dir> <cover.jpg> <out.json> [contact-sheet.jpg]
  frames dir: public/brochure/frames (manifest.json, drop/NNNN.webp, crane/NNNN.webp)
Writes {"drop": [x0,y0, … x3,y3], "crane": [[…], …]} in frame pixels, corners in the order
top-left, top-right, bottom-right, bottom-left of the cover.
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.optimize import minimize
from scipy.ndimage import map_coordinates, gaussian_filter

frames_dir, cover_p, out_p = sys.argv[1:4]
sheet_p = sys.argv[4] if len(sys.argv) > 4 else None
man = json.load(open(f"{frames_dir}/manifest.json"))
W, H = man["w"], man["h"]
K = 0.5  # fit on half-size frames

cover = np.asarray(Image.open(cover_p).convert("L").resize((160, 240), Image.LANCZOS), np.float32) / 255
cover = gaussian_filter(cover, 1.0)

# sample grid in cover space; u, v in 0..1 is the cover, the rest a ring of table around it
N = 56
g = np.linspace(-0.12, 1.12, N)
U, V = np.meshgrid(g, g * 1.0)
U, V = U.ravel(), V.ravel()
inside = (U >= 0) & (U <= 1) & (V >= 0) & (V <= 1)
model = np.full(U.shape, 0.8, np.float32)  # the table is lighter than the cover on average
model[inside] = map_coordinates(cover, [V[inside] * (cover.shape[0] - 1), U[inside] * (cover.shape[1] - 1)], order=1)
model = (model - model.mean()) / model.std()


def homography(q):
    src = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
    A = []
    for (x, y), (X, Y) in zip(src, q):
        A.append([x, y, 1, 0, 0, 0, -X * x, -X * y, -X])
        A.append([0, 0, 0, x, y, 1, -Y * x, -Y * y, -Y])
    _, _, vt = np.linalg.svd(np.array(A))
    return vt[-1].reshape(3, 3)


def sample(img, q):
    Hm = homography(q)
    p = Hm @ np.vstack([U, V, np.ones_like(U)])
    x, y = p[0] / p[2], p[1] / p[2]
    return map_coordinates(img, [y, x], order=1, mode="nearest")


def cost(flat, img):
    s = sample(img, flat.reshape(4, 2))
    s = (s - s.mean()) / (s.std() + 1e-6)
    return -float((s * model).mean())


def load(clip, i):
    im = Image.open(f"{frames_dir}/{clip}/{i + 1:04d}.webp").convert("L")
    im = im.resize((round(W * K), round(H * K)), Image.LANCZOS)
    return gaussian_filter(np.asarray(im, np.float32) / 255, 0.8)


def fit(img, q0):
    best = q0.ravel() * K
    for _ in range(2):
        r = minimize(cost, best, args=(img,), method="Powell", options={"xtol": 0.05, "ftol": 1e-5, "maxfev": 6000})
        best = r.x
    return best.reshape(4, 2) / K, -r.fun


# measured by eye on the last drop frame (1600×900): top-left, top-right, bottom-right, bottom-left
q = np.array([[710, 327.5], [904, 342.5], [877.5, 560], [651, 539]], float)
q, score = fit(load("drop", man["drop"] - 1), q)
drop = q.copy()
print("drop", round(score, 3), q.round(1).tolist())
crane = []
for i in range(man["crane"]):
    q, score = fit(load("crane", i), q)
    crane.append(q.copy())
    if i % 10 == 0 or score < 0.6:
        print("crane", i, round(score, 3))
crane = np.array(crane)

# smooth the tracks (the fit jitters by a fraction of a pixel), keeping both ends where they are
sm = crane.copy()
for k in range(3, len(crane) - 3):
    sm[k] = crane[k - 3 : k + 4].mean(0)
# the last crane frame is where the 3D scene takes over: ease the final frames onto its exact brochure box
# (centred, 62 % of the frame height, as make_end_frame.py and table-scene.ts place it)
bh = round(H * 0.62); bw = round(bh * 2 / 3); x0, y0 = (W - bw) // 2, (H - bh) // 2
exact = np.array([[x0, y0], [x0 + bw, y0], [x0 + bw, y0 + bh], [x0, y0 + bh]], float)
TAIL = 15
for k in range(TAIL):
    t = (k + 1) / TAIL
    i = len(sm) - TAIL + k
    sm[i] = sm[i] * (1 - t) + exact * t


# the room's light on the cover in each frame (warmer while the camera is low): the colour to multiply the
# sharp cover with, at half strength and never brighter, so the overlay sits in the frame like the video's cover
cov_rgb = np.asarray(Image.open(cover_p).convert("RGB").resize((256, 384)), float)[20:-20, 20:-20].mean((0, 1))


def tint(clip, i, qq):
    fr = Image.open(f"{frames_dir}/{clip}/{i + 1:04d}.webp").convert("RGB")
    w = fr.transform((256, 384), Image.QUAD, [*qq[0], *qq[3], *qq[2], *qq[1]], Image.BILINEAR)
    r = np.asarray(w, float)[20:-20, 20:-20].mean((0, 1)) / cov_rgb
    r = 1 - 0.5 * (1 - r / r.max())
    return (r * min(1.0, r.max())).round(3).tolist()


tints = np.array([tint("crane", i, sm[i]) for i in range(len(sm))])
tints = np.array([tints[max(0, k - 4) : k + 5].mean(0) for k in range(len(tints))]).round(3)
json.dump({"w": W, "h": H, "drop": drop.ravel().round(2).tolist(), "dropTint": tint("drop", man["drop"] - 1, drop),
           "crane": [c.ravel().round(2).tolist() for c in sm], "craneTint": tints.tolist()}, open(out_p, "w"))

if sheet_p:
    picks = [("drop", man["drop"] - 1, drop)] + [("crane", i, sm[i]) for i in (0, 20, 40, 60, 80, 100, man["crane"] - 1)]
    sheet = Image.new("RGB", (4 * 400, 2 * 225))
    for n, (clip, i, qq) in enumerate(picks):
        im = Image.open(f"{frames_dir}/{clip}/{i + 1:04d}.webp").convert("RGB")
        d = ImageDraw.Draw(im)
        d.polygon([tuple(p) for p in qq], outline=(0, 255, 255), width=3)
        sheet.paste(im.resize((400, 225)), ((n % 4) * 400, (n // 4) * 225))
    sheet.save(sheet_p)
