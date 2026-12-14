#!/usr/bin/env python3
"""Copies the files the site needs into dist/ for Cloudflare Workers.

Only what is listed here is published. README, LICENSE, tools/, wrangler.jsonc
and everything else in the repository stay out of the upload.

    python3 build-dist.py
"""
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
SITE = "https://portfolio.jorven.de/"

FILES = [
    "index.html", "404.html", "_headers", "robots.txt", "site.webmanifest",
    "favicon.svg", "favicon.ico", "favicon-32.png", "apple-touch-icon.png", "og.png",
]
DIRS = ["assets", "icons"]


def main():
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    for name in FILES:
        src = ROOT / name
        if not src.is_file():
            sys.exit(f"missing: {name}")
        shutil.copy2(src, DIST / name)
    for name in DIRS:
        shutil.copytree(ROOT / name, DIST / name, ignore=shutil.ignore_patterns(".*", "__pycache__"))
    index = (DIST / "index.html").read_text(encoding="utf-8")
    if f'<link rel="canonical" href="{SITE}">' not in index:
        sys.exit("index.html has no canonical link to " + SITE)
    count = sum(1 for p in DIST.rglob("*") if p.is_file())
    print(f"dist/: {count} files")


if __name__ == "__main__":
    main()
