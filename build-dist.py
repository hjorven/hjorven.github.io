#!/usr/bin/env python3
"""
Build script for hjorven portfolio.
Copies only necessary website files to dist/ for Cloudflare Workers deployment.
Excludes git metadata, readme, tools, etc.
SEO-Metadaten werden auf portfolio.jorven.de aktualisiert.
Link-Ersetzung ist selektiv: nur SEO-Tags, alle anderen Links bleiben erhalten.
"""

import os
import shutil
import re

SOURCE_DIR = "."
DIST_DIR = "dist"

# Files/dirs to exclude from copy
EXCLUDE = {
    ".git", ".gitignore", ".nojekyll", "build-dist.py",
    "package.json", "package-lock.json", "pnpm-lock.yaml",
    "README.md", "README.de.md", "CONTRIBUTING.md", "CONTRIBUTING.de.md",
    "LICENSE", ".DS_Store",
    "tools", "test", ".github",
    "docs", "supabase", "test-results", "skripte",
}

# SEO metadata - immer auf portfolio.jorven.de aktualisieren
SEO_PATTERNS = [
    # Canonical URL
    (r'(<link rel="canonical" href=")[^"]*"', r'\1https://portfolio.jorven.de/"'),
    # OpenGraph URL
    (r'(<meta property="og:url" content=")[^"]*"', r'\1https://portfolio.jorven.de/"'),
    # OpenGraph Image
    (r'(<meta property="og:image" content=")[^"]*"', r'\1https://portfolio.jorven.de/og.png"'),
    # Twitter Image
    (r'(<meta name="twitter:image" content=")[^"]*"', r'\1https://portfolio.jorven.de/og.png"'),
]

def should_exclude(name):
    """Check if a file/directory should be excluded."""
    basename = os.path.basename(name)
    if basename in EXCLUDE:
        return True
    return False


def fix_urls_in_html(content):
    """Fix URLs in HTML files - only SEO metadata, leave all other links unchanged."""
    for pattern, replacement in SEO_PATTERNS:
        content = re.sub(pattern, replacement, content)
    return content


def main():
    # Clean dist directory
    if os.path.exists(DIST_DIR):
        shutil.rmtree(DIST_DIR)
    os.makedirs(DIST_DIR, exist_ok=True)
    
    # Copy index.html and fix URLs (only SEO)
    src_index = os.path.join(SOURCE_DIR, "index.html")
    dst_index = os.path.join(DIST_DIR, "index.html")
    
    if os.path.exists(src_index):
        with open(src_index, "r", encoding="utf-8") as f:
            content = f.read()
        content = fix_urls_in_html(content)
        with open(dst_index, "w", encoding="utf-8") as f:
            f.write(content)
        print("Copied index.html with SEO URL fixes")
    
    # Copy font files
    src_fonts = os.path.join(SOURCE_DIR, "fonts")
    if os.path.isdir(src_fonts):
        dst_fonts = os.path.join(DIST_DIR, "fonts")
        os.makedirs(dst_fonts, exist_ok=True)
        for f in os.listdir(src_fonts):
            if should_exclude(f):
                continue
            src_f = os.path.join(src_fonts, f)
            dst_f = os.path.join(dst_fonts, f)
            if os.path.isfile(src_f):
                shutil.copy2(src_f, dst_f)
                print(f"Copied font: {f}")
    
    # Copy icon files
    src_icons = os.path.join(SOURCE_DIR, "icons")
    if os.path.isdir(src_icons):
        dst_icons = os.path.join(DIST_DIR, "icons")
        os.makedirs(dst_icons, exist_ok=True)
        for f in os.listdir(src_icons):
            if should_exclude(f):
                continue
            src_f = os.path.join(src_icons, f)
            dst_f = os.path.join(dst_icons, f)
            if os.path.isfile(src_f):
                shutil.copy2(src_f, dst_f)
                print(f"Copied icon: {f}")
    
    # Copy img files
    src_img = os.path.join(SOURCE_DIR, "img")
    if os.path.isdir(src_img):
        dst_img = os.path.join(DIST_DIR, "img")
        os.makedirs(dst_img, exist_ok=True)
        for f in os.listdir(src_img):
            if should_exclude(f):
                continue
            src_f = os.path.join(src_img, f)
            dst_f = os.path.join(dst_img, f)
            if os.path.isfile(src_f):
                shutil.copy2(src_f, dst_f)
                print(f"Copied img: {f}")
    
    # Copy project-specific privacy notice
    src_privacy = os.path.join(SOURCE_DIR, "datenschutz.html")
    if os.path.exists(src_privacy):
        shutil.copy2(src_privacy, os.path.join(DIST_DIR, "datenschutz.html"))
        print("Copied datenschutz.html")

    # Copy site.webmanifest
    src_manifest = os.path.join(SOURCE_DIR, "site.webmanifest")
    if os.path.exists(src_manifest):
        shutil.copy2(src_manifest, os.path.join(DIST_DIR, "site.webmanifest"))
        print("Copied site.webmanifest")
    
    # Copy og.png
    src_og = os.path.join(SOURCE_DIR, "og.png")
    if os.path.exists(src_og):
        shutil.copy2(src_og, os.path.join(DIST_DIR, "og.png"))
        print("Copied og.png")

    # Copy _headers (Security-Header fuer Cloudflare Workers Static Assets)
    src_headers = os.path.join(SOURCE_DIR, "_headers")
    if os.path.exists(src_headers):
        shutil.copy2(src_headers, os.path.join(DIST_DIR, "_headers"))
        print("Copied _headers")
    
    # Copy favicon files at root level
    for f in os.listdir(SOURCE_DIR):
        fpath = os.path.join(SOURCE_DIR, f)
        if f.endswith((".png", ".ico", ".svg")) and os.path.isfile(fpath):
            if not should_exclude(f):
                shutil.copy2(fpath, os.path.join(DIST_DIR, f))
                print(f"Copied {f}")
    
    # Create .nojekyll file
    with open(os.path.join(DIST_DIR, ".nojekyll"), "w") as f:
        f.write("")
    print("Created .nojekyll")
    
    # Copy CSS directory if it exists
    src_css = os.path.join(SOURCE_DIR, "css")
    if os.path.isdir(src_css):
        dst_css = os.path.join(DIST_DIR, "css")
        os.makedirs(dst_css, exist_ok=True)
        for f in os.listdir(src_css):
            if should_exclude(f):
                continue
            src_f = os.path.join(src_css, f)
            dst_f = os.path.join(dst_css, f)
            if os.path.isfile(src_f):
                shutil.copy2(src_f, dst_f)
                print(f"Copied css: {f}")
    
    print(f"\nBuild complete! Output in {DIST_DIR}/")

if __name__ == "__main__":
    main()