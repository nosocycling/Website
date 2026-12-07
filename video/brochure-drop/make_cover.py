"""Lay out the NOSO catalogue cover on the rider photo.
Usage: python make_cover.py <photo> <fonts dir> <out.jpg> [logo.png]
"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

photo, fonts, out = sys.argv[1:4]
LOGO = sys.argv[4] if len(sys.argv) > 4 else "../../Media/Logo/LOGO_NOSO_Weiss 2024-10-30 12_49_42.png"
W, H = 1600, 2400
ORANGE = (243, 86, 44)
CREAM = (246, 241, 232)

img = Image.open(photo).convert("RGB")
s = max(W / img.width, H / img.height)
img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
img = img.crop(((img.width - W) // 2, (img.height - H) // 2, (img.width - W) // 2 + W, (img.height - H) // 2 + H))

anton = lambda px: ImageFont.truetype(f"{fonts}/anton.ttf", px)


def shadowed(layer_fn, blur=14, offset=(0, 10), alpha=150):
    """Draw text with a soft drop shadow so it reads like printed ink on a photo."""
    sh = Image.new("L", (W, H), 0)
    layer_fn(ImageDraw.Draw(sh), 255)
    sh = sh.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: v * alpha // 255)
    img.paste((0, 0, 0), offset, sh)


# masthead: the real NOSO logo (Media/Logo, white version) across the sky
logo = Image.open(LOGO).convert("RGBA")
logo = logo.crop(logo.getchannel("A").getbbox())
lw_ = int(W * 0.86)
logo = logo.resize((lw_, round(logo.height * lw_ / logo.width)), Image.LANCZOS)
la = logo.getchannel("A")
mx, my = (W - lw_) // 2, 125
sh = Image.new("L", (W, H), 0)
sh.paste(la, (mx, my))
sh = sh.filter(ImageFilter.GaussianBlur(14)).point(lambda v: v * 150 // 255)
img.paste((0, 0, 0), (0, 10), sh)
img.paste(CREAM, (mx, my, mx + lw_, my + logo.height), la)
mast_bottom = my + logo.height

d = ImageDraw.Draw(img)
line = "KIT KATALOG  ·  DROP 01"
f = anton(64)
lw = d.textlength(line, font=f)
d.text(((W - lw) / 2, mast_bottom + 30), line, font=f, fill=CREAM)

# issue box top right
f = anton(44)
t = "Nr. 01 · 2027"
tw = d.textlength(t, font=f)
d.rectangle((W - tw - 80, 22, W - 40, 88), fill=CREAM)
d.text((W - tw - 60, 26), t, font=f, fill=(20, 20, 20))

# cover lines bottom left on the dark road
f = anton(150)
shadowed(lambda dd, v: (dd.text((70, H - 400), "NOT FOR SALE.", font=f, fill=v), dd.text((70, H - 230), "FOR RIDERS.", font=f, fill=v)), blur=10, offset=(0, 6))
d.text((70, H - 400), "NOT FOR SALE.", font=f, fill=CREAM)
d.text((70, H - 230), "FOR RIDERS.", font=f, fill=ORANGE)

# sticker
cx, cy, r = W - 260, H - 560, 150
sticker = Image.new("RGBA", (2 * r + 40, 2 * r + 40), (0, 0, 0, 0))
sd = ImageDraw.Draw(sticker)
sd.ellipse((20, 20, 20 + 2 * r, 20 + 2 * r), fill=ORANGE + (255,))
f = anton(66)
for i, word in enumerate(["NUR FÜR", "MEMBERS"]):
    ww = sd.textlength(word, font=f)
    sd.text((20 + r - ww / 2, 20 + r - 78 + i * 76), word, font=f, fill=CREAM)
sticker = sticker.rotate(12, resample=Image.BICUBIC)
img.paste(sticker, (cx - sticker.width // 2, cy - sticker.height // 2), sticker)

img.save(out, quality=90)
print(out, img.size)
