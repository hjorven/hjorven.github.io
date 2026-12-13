#!/usr/bin/env python3
"""Draws the icons and the link preview of the portfolio in the style of jorven.de.

    pip install numpy pillow
    python3 tools/brand.py

Writes favicon.svg, favicon-32.png, favicon.ico, apple-touch-icon.png, icons/*.png and og.png
into the repository root. Fonts come from fonts/.
"""
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
INK, LIME, PAPER, MUTE = (15, 17, 13), (215, 255, 60), (239, 238, 230), (141, 146, 127)

# The signature from jorven.de (one path, only M and C commands)
SIG = ("M643 -715C638 -710 627 -708 614 -687C601 -666 586 -634 567 -586C548 -538 524 -464 501 -400C478 -336 457 -262 428 -200"
       "C399 -138 370 -85 340 -50C310 -15 278 0 245 -5C212 -10 181 -32 160 -70C139 -108 126 -162 127 -220C128 -278 142 -337 168 -390"
       "C194 -443 232 -490 281 -520C330 -550 390 -563 452 -558C514 -553 577 -530 635 -492C693 -454 746 -402 789 -338"
       "C832 -274 865 -198 887 -119C909 -40 920 42 918 121")
# The J of the icons, drawn by hand in a 64 x 64 box
J_PATH = "M41 13C41 20 41 30 40 38C39 46 34 51 27 50C22 49 19 45 19 41"


def bezier_points(d, steps=24):
    """Points along an SVG path of M and C commands."""
    toks = re.findall(r"[MC]|-?\d+(?:\.\d+)?", d)
    pts, i, cur = [], 0, None
    while i < len(toks):
        if toks[i] == "M":
            cur = (float(toks[i + 1]), float(toks[i + 2]))
            pts.append(cur)
            i += 3
        elif toks[i] == "C":
            i += 1
            while i < len(toks) and toks[i] not in "MC":
                p1, p2, p3 = [(float(toks[i + k]), float(toks[i + k + 1])) for k in (0, 2, 4)]
                for s in range(1, steps + 1):
                    t = s / steps
                    a, b, c, e = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3
                    pts.append((a * cur[0] + b * p1[0] + c * p2[0] + e * p3[0], a * cur[1] + b * p1[1] + c * p2[1] + e * p3[1]))
                cur = p3
                i += 6
        else:
            i += 1
    return pts


def stroke(d, pts, width, fill):
    """A round-capped stroke, stamped as a dense row of discs (PIL's wide lines fray at the joints)."""
    r = width / 2
    step = max(.5, r / 4)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[-1:]):
        n = max(1, int(np.hypot(x1 - x0, y1 - y0) / step))
        for t in np.linspace(0, 1, n, endpoint=False):
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            d.ellipse((x - r, y - r, x + r, y + r), fill=fill)


# ---------- noise and contour lines, as on the page ----------
def fbm(x, y, seed=0.0):
    def h(ix, iy):
        s = np.sin(ix * 127.1 + iy * 311.7 + seed) * 43758.5453
        return s - np.floor(s)

    def vn(x, y):
        xi, yi = np.floor(x), np.floor(y)
        xf, yf = x - xi, y - yi
        u, v = xf * xf * (3 - 2 * xf), yf * yf * (3 - 2 * yf)
        a, b, c, e = h(xi, yi), h(xi + 1, yi), h(xi, yi + 1), h(xi + 1, yi + 1)
        return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v

    return vn(x, y) * .6 + vn(x * 2.1, y * 2.1) * .28 + vn(x * 4.3, y * 4.3) * .12


def contour_segments(F, cs, levels):
    """Marching squares. F has shape (ny+1, nx+1); returns line segments in pixels."""
    segs = []
    a, b, c, d = F[:-1, :-1], F[:-1, 1:], F[1:, 1:], F[1:, :-1]
    ny, nx = a.shape
    J, I = np.mgrid[0:ny, 0:nx]
    for lv in levels:
        k = (a > lv) * 8 + (b > lv) * 4 + (c > lv) * 2 + (d > lv) * 1
        for j, i in zip(*np.where((k > 0) & (k < 15))):
            A, B, C, D = a[j, i], b[j, i], c[j, i], d[j, i]
            x, y = I[j, i] * cs, J[j, i] * cs
            T = (x + cs * (lv - A) / (B - A), y) if B != A else (x, y)
            R = (x + cs, y + cs * (lv - B) / (C - B)) if C != B else (x + cs, y)
            Bo = (x + cs * (lv - D) / (C - D), y + cs) if C != D else (x, y + cs)
            L = (x, y + cs * (lv - A) / (D - A)) if D != A else (x, y)
            kk = k[j, i]
            pairs = {1: [(L, Bo)], 14: [(L, Bo)], 2: [(Bo, R)], 13: [(Bo, R)], 3: [(L, R)], 12: [(L, R)],
                     4: [(T, R)], 11: [(T, R)], 5: [(L, T), (Bo, R)], 6: [(T, Bo)], 9: [(T, Bo)],
                     7: [(L, T)], 8: [(L, T)], 10: [(T, R), (L, Bo)]}[kk]
            segs += pairs
    return segs


def topo(w, h, cs, alpha, width, seed=0.0, scale=3.2):
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    nx, ny = int(np.ceil(w / cs)), int(np.ceil(h / cs))
    J, I = np.mgrid[0:ny + 1, 0:nx + 1]
    sc = scale / max(w, h)
    F = fbm(I * cs * sc, J * cs * sc + 4.7, seed)
    for p, q in contour_segments(F, cs, np.arange(.18, .86, .045)):
        d.line((p, q), fill=(*LIME, alpha), width=width)
    return layer


def mona(px, wdth=75, wght=900):
    f = ImageFont.truetype(str(ROOT / "fonts" / "mona-sans-wdth-wght.woff2"), px)
    f.set_variation_by_axes([wdth, wght])
    return f


def inter(px, wght=600):
    f = ImageFont.truetype(str(ROOT / "fonts" / "inter-tight-latin-wght-normal.woff2"), px)
    f.set_variation_by_axes([wght])
    return f


# ---------- icons ----------
def icon(size, maskable=False):
    ss = 4
    n = size * ss
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if maskable:
        d.rectangle((0, 0, n, n), fill=LIME)
        k, off = n / 64 * .7, n * .15
    else:
        d.rounded_rectangle((0, 0, n - 1, n - 1), radius=n * 14 / 64, fill=LIME)
        k, off = n / 64, 0
    pts = [(off + x * k, off + y * k) for x, y in bezier_points(J_PATH)]
    stroke(d, pts, 7.5 * k, INK)
    return im.resize((size, size), Image.LANCZOS)


def favicon_svg():
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n'
            '  <rect width="64" height="64" rx="14" fill="#d7ff3c"/>\n'
            f'  <path d="{J_PATH}" fill="none" stroke="#0f110d" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>\n'
            '</svg>\n')


# ---------- link preview ----------
def og():
    S = 2
    W, H = 1200 * S, 630 * S
    im = Image.new("RGBA", (W, H), (*INK, 255))
    im.alpha_composite(topo(W, H, 14 * S, 60, round(1.2 * S), seed=1.3))
    d = ImageDraw.Draw(im)
    # name, bottom left, as large as the width allows
    word = "PORTFOLIO"
    px = 400 * S
    f = mona(px)
    while f.getlength(word) > W - 2 * 52 * S:
        px -= 4 * S
        f = mona(px)
    d.text((44 * S, H - 120 * S), word, font=f, fill=LIME, anchor="ls")
    # signature, drawn over the name like in the hero
    sig = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sig)
    k = .42 * S
    pts = [(260 * S + (x - 127) * k, 300 * S + (y + 715) * k * .9 - 260 * S) for x, y in bezier_points(SIG)]
    stroke(sd, pts, 7 * S, PAPER)
    im.alpha_composite(sig.rotate(7, resample=Image.BICUBIC, center=(W * .35, H * .35)))
    d.text((52 * S, 60 * S + 14 * S), "Portfolio, the long version", font=inter(22 * S, 500), fill=MUTE, anchor="ls")
    d.text((W - 52 * S, 60 * S + 14 * S), "hjorven.github.io", font=inter(22 * S, 500), fill=MUTE, anchor="rs")
    d.text((52 * S, H - 58 * S), "Games, apps and clocks. With the commands to build each one.", font=inter(34 * S, 600), fill=PAPER, anchor="ls")
    return im.convert("RGB").resize((1200, 630), Image.LANCZOS)


def main():
    (ROOT / "favicon.svg").write_text(favicon_svg(), encoding="utf-8")
    icon(32).save(ROOT / "favicon-32.png", optimize=True)
    icon(48).save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    # the touch icon is square without transparency; iOS rounds the corners itself
    Image.alpha_composite(Image.new("RGBA", (180, 180), (*LIME, 255)), icon(180, maskable=False)).convert("RGB").save(ROOT / "apple-touch-icon.png", optimize=True)
    (ROOT / "icons").mkdir(exist_ok=True)
    icon(192).save(ROOT / "icons" / "icon-192.png", optimize=True)
    icon(512).save(ROOT / "icons" / "icon-512.png", optimize=True)
    icon(512, maskable=True).save(ROOT / "icons" / "icon-maskable-512.png", optimize=True)
    og().save(ROOT / "og.png", optimize=True)
    for p in ["favicon.svg", "favicon-32.png", "favicon.ico", "apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "og.png"]:
        print(f"  {p}  {(ROOT / p).stat().st_size / 1024:.0f} kB")


if __name__ == "__main__":
    main()
