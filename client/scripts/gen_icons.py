"""Builds the Angaza Center logo files and the app icons.

Source: scripts/angaza-logo-source.png, the white Angaza Center logo with a
transparent background, taken from the Angaza Center brand template in Canva.
Run from client/:  python scripts/gen_icons.py   (needs Pillow)

Writes to public/:
  brand/angaza-logo-white.png  full logo, white, for dark teal panels
  brand/angaza-logo-teal.png   full logo, deep teal, for light backgrounds
  brand/angaza-mark-white.png  the "A" mark only, white
  favicon-96x96.png, apple-touch-icon.png, pwa-192x192.png, pwa-512x512.png,
  pwa-maskable-512x512.png     white mark on a deep teal tile
"""
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parent / 'public'
DEEP_TEAL = (5, 79, 95)  # #054f5f, Angaza Center's main colour

src = Image.open(HERE / 'angaza-logo-source.png').convert('RGBA')
alpha = src.getchannel('A')


def trim(im):
    return im.crop(im.getchannel('A').getbbox())


def first_gap(a, start):
    """First fully transparent row at or below `start` (between mark and wordmark)."""
    w, h = a.size
    px = a.load()
    for y in range(start, h):
        if all(px[x, y] < 8 for x in range(w)):
            return y
    return h


logo = trim(src)
mark = trim(src.crop((0, 0, src.width, first_gap(alpha, src.height // 3))))


def tint(im, rgb):
    """Same shape and shading (the logo's shading lives in its alpha), new colour."""
    out = Image.new('RGBA', im.size, rgb + (0,))
    out.putalpha(im.getchannel('A'))
    return out


def fit(im, width=None, height=None):
    if width:
        height = round(im.height * width / im.width)
    else:
        width = round(im.width * height / im.height)
    return im.resize((width, height), Image.LANCZOS)


brand = PUBLIC / 'brand'
brand.mkdir(exist_ok=True)
fit(logo, width=720).save(brand / 'angaza-logo-white.png', optimize=True)
fit(tint(logo, DEEP_TEAL), width=720).save(brand / 'angaza-logo-teal.png', optimize=True)
fit(mark, height=256).save(brand / 'angaza-mark-white.png', optimize=True)


def tile(size, mark_frac, radius_frac):
    """White mark centred on a deep teal tile. radius_frac 0 gives a full square."""
    scale = 4  # draw big, shrink once, for smooth corners
    s = size * scale
    bg = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle((0, 0, s - 1, s - 1), radius=round(s * radius_frac), fill=DEEP_TEAL + (255,))
    box = round(s * mark_frac)
    m = fit(mark, width=box) if mark.width >= mark.height else fit(mark, height=box)
    bg.alpha_composite(m, ((s - m.width) // 2, (s - m.height) // 2))
    return bg.resize((size, size), Image.LANCZOS)


for name, size, frac, radius in [
    ('favicon-96x96.png', 96, 0.78, 0.22),
    ('apple-touch-icon.png', 180, 0.66, 0.0),   # iOS rounds the corners itself
    ('pwa-192x192.png', 192, 0.70, 0.22),
    ('pwa-512x512.png', 512, 0.70, 0.22),
    ('pwa-maskable-512x512.png', 512, 0.56, 0.0),  # mark inside the 80% safe zone
]:
    tile(size, frac, radius).save(PUBLIC / name, optimize=True)
    print('wrote', name)
print('wrote brand/angaza-logo-white.png, angaza-logo-teal.png, angaza-mark-white.png')
