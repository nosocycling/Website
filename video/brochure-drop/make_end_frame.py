"""Build the last frame of the camera move: the top-down table plate with the NOSO brochure on it.
The website's three.js scene draws exactly this (same plate, same brochure box, same shadow), so the
video can hand over to the live 3D brochure without a visible jump.

Usage: python make_end_frame.py <plate.png> <cover.jpg> <out.png> <layout.json>
"""
import json, sys
from PIL import Image, ImageDraw, ImageFilter

plate_p, cover_p, out_p, layout_p = sys.argv[1:5]
plate = Image.open(plate_p).convert("RGB")
W, H = plate.size

# brochure: centred, 62 % of the frame height, upright (spine on the left)
BH = 0.62  # share of plate height
ASPECT = 2 / 3
bh = round(H * BH)
bw = round(bh * ASPECT)
x0, y0 = (W - bw) // 2, (H - bh) // 2

# shadow: window light from the left → soft shadow to the right and a little down, plus a tight contact shadow
SH = {"dx": 0.010, "dy": 0.006, "blur": 0.014, "alpha": 0.42, "contactBlur": 0.0025, "contactAlpha": 0.5}
for dx, dy, blur, alpha in [(SH["dx"], SH["dy"], SH["blur"], SH["alpha"]), (0.0015, 0.0015, SH["contactBlur"], SH["contactAlpha"])]:
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).rectangle((x0 + dx * H, y0 + dy * H, x0 + bw + dx * H, y0 + bh + dy * H), fill=round(255 * alpha))
    m = m.filter(ImageFilter.GaussianBlur(blur * H))
    plate.paste((25, 18, 10), (0, 0), m)

cover = Image.open(cover_p).convert("RGB").resize((bw, bh), Image.LANCZOS)
plate.paste(cover, (x0, y0))
plate.save(out_p)

json.dump({"width": W, "height": H, "brochureHeight": BH, "aspect": ASPECT, "shadow": SH}, open(layout_p, "w"), indent=2)
print(out_p, W, H, bw, bh)
