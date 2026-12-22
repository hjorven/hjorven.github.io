# portfolio.jorven.de

The public projects on [hjorven](https://github.com/hjorven)'s GitHub in one list (empty repositories and forks left out): what each one does, what was hard, and the commands to run it. The long version of [jorven.de](https://jorven.de), in the same style.

**Live:** https://portfolio.jorven.de/

## What's on the page

- An index of 21 projects in four groups (games, web tools, apps and hardware, small things). Each row opens to show a description, the hard part, the stack, a Play and a Code link, and the commands to run it with a copy button.
- A filter by group, a timeline by the month of each repository's first commit, and a count of the tools and languages used in at least two projects.
- Contour lines in the hero (drawn once, never animated) and the hand-drawn signature from jorven.de.
- No frameworks, no trackers, no inline scripts or styles. Fonts are self-hosted. Without JavaScript every row still opens; only the filter and the copy buttons need it.

## How it is built

The project list lives in [`tools/projects.json`](tools/projects.json). The page is generated from it and committed, so GitHub Pages and Cloudflare serve the same file.

```bash
python3 tools/build_page.py    # writes index.html and 404.html, sets ?v= on CSS and JS to a hash of their content
python3 tools/brand.py         # icons and og.png (needs numpy and pillow)
```

Every fact in `projects.json` comes from the project's own repository (README, code, first commit). The games' text is German in most of them; the page says so per project.

## Run locally

```bash
git clone https://github.com/hjorven/hjorven.github.io.git
cd hjorven.github.io
python3 -m http.server 8000
```

Then open http://localhost:8000. To test with the real headers (CSP, 404 page), build `dist/` and use Wrangler:

```bash
python3 build-dist.py
npx wrangler dev
```

## Hosting

portfolio.jorven.de is a Cloudflare Worker with static assets (`jorven-portfolio`). Every push to `main` runs `python3 build-dist.py`, which copies only the files the site needs into `dist/`, and then `npx wrangler deploy`. README, LICENSE, `tools/` and `wrangler.jsonc` are not uploaded. [`wrangler.jsonc`](wrangler.jsonc) turns off the `workers.dev` address, preview URLs and request logs. Security headers are in [`_headers`](_headers).

The same files are also served by GitHub Pages at https://hjorven.github.io/. The canonical address is portfolio.jorven.de. Project sites such as https://hjorven.github.io/wallpapers/ come from their own repositories.

## Fonts

Mona Sans (display), Inter Tight (text), Instrument Serif italic (the spoken parts) and IBM Plex Mono (commands), all under the SIL Open Font License.

## License

The code, images and scripts are under the MIT License (`LICENSE`). The fonts are under the SIL Open Font License; their copyright notices and the license text are in `assets/fonts/LICENSE`.
