# hjorven.github.io

Portfolio of [hjorven](https://github.com/hjorven), the long version of [jorven.de](https://jorven.de) and in the same style: green-black ground, one acid lime, huge narrow type, a hand-drawn signature and contour lines.

Live: https://hjorven.github.io/

## Features

- Seven projects (four featured as stacked cards) with install commands for each one, filterable by type
- Live drawings per featured project on canvas: hex tiles for Poly Battle, contour frames for the wallpapers, a 1-bit dithered sphere for the Dither Workshop, a power graph for the Satisfactory app
- Live binary clock
- Contour lines and a cursor trail in the hero, the signature draws itself, highlighter marks and circled numbers appear on scroll
- Wallpapers: iPad Safari start-page backgrounds at [/wallpapers/](https://hjorven.github.io/wallpapers/), kept in their own repository (see below)
- Favicon, home-screen icons, web manifest and a link preview image (`og.png`)
- No build step, no frameworks, no trackers. Fonts are self-hosted. With reduced motion everything stands still.

## Wallpapers

The wallpapers live in their own repository: [hjorven/wallpapers](https://github.com/hjorven/wallpapers), served at https://hjorven.github.io/wallpapers/. GitHub Pages serves that project site under the same path, so the link keeps working.

## Run locally

```bash
git clone https://github.com/hjorven/hjorven.github.io.git
cd hjorven.github.io
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Icons and link preview

`tools/brand.py` draws the favicons, the home-screen icons and `og.png` with the same fonts, colours, contour lines and signature as the page.

```bash
pip install numpy pillow
python3 tools/brand.py
```

## Fonts

Mona Sans (display), Inter Tight (text), Instrument Serif italic (the spoken parts) and IBM Plex Mono (commands), all under the SIL Open Font License.

## License

The code, images and scripts are under the MIT License (`LICENSE`). The fonts are under the SIL Open Font License; their copyright notices and the license text are in `fonts/LICENSE`.
