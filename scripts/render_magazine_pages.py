"""Draws every page of the NOSO magazine (src/components/brochure/pages.tsx) to a picture for the 3D flipbook.

Run it again whenever a page changes. Needs the dev server (npm run dev) and Google Chrome:
    python scripts/render_magazine_pages.py [http://localhost:3000]
Writes public/brochure/pages/00.jpg, 01.jpg, ... (1024 x 1536).
"""
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000").rstrip("/")
OUT = Path(__file__).resolve().parent.parent / "public" / "brochure" / "pages"
CHROME_PATHS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "google-chrome",
]


def chrome() -> str:
    for p in CHROME_PATHS:
        if Path(p).exists() or "/" not in p and "\\" not in p:
            return p
    raise SystemExit("Google Chrome not found")


def exists(i: int) -> bool:
    try:
        with urllib.request.urlopen(f"{BASE}/magazine-print?page={i}") as r:
            return r.status == 200
    except urllib.error.HTTPError:
        return False


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    exe = chrome()
    i = 0
    with tempfile.TemporaryDirectory() as tmp:
        while exists(i):
            png = Path(tmp) / f"{i}.png"
            subprocess.run(
                [exe, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=683,1024",
                 "--force-device-scale-factor=1.5", "--virtual-time-budget=10000",
                 f"--screenshot={png}", f"{BASE}/magazine-print?page={i}"],
                check=True, capture_output=True,
            )
            Image.open(png).convert("RGB").save(OUT / f"{i:02d}.jpg", quality=86, optimize=True, progressive=True)
            print(f"page {i:02d} done")
            i += 1
    print(f"{i} pages in {OUT}")


if __name__ == "__main__":
    main()
