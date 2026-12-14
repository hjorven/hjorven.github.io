#!/usr/bin/env python3
"""Writes index.html and 404.html from tools/projects.json.

Run it after every change to the project list:

    python3 tools/build_page.py

The page has no inline scripts or styles, so the Content-Security-Policy in
_headers can stay at script-src 'self' and style-src 'self'.
"""
import hashlib
import html
import json
import re
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "tools" / "projects.json").read_text(encoding="utf-8"))
SIG = [l.strip() for l in (ROOT / "tools" / "signature.txt").read_text().splitlines() if l.strip()]
SITE = "https://portfolio.jorven.de/"
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

e = html.escape
projects = DATA["projects"]
groups = DATA["groups"]
gname = {g["id"]: g["name"] for g in groups}


def sig(cls="sig", ident=None, width=None):
    paths = "".join(f'<path d="{d}"{f" stroke-width={chr(34)}{width}{chr(34)}" if width else ""}/>' for d in SIG)
    idattr = f' id="{ident}"' if ident else ""
    return f'<svg class="{cls}"{idattr} viewBox="-22 -765 2734 910" aria-hidden="true">{paths}</svg>'


def month(ym):
    y, m = ym.split("-")
    return f"{MONTHS[int(m) - 1]} {y}"


def name_html(p):
    return f'<span lang="de">{e(p["name"])}</span>' if p.get("de") else e(p["name"])


def item(i, p):
    num = f"{i:02d}"
    links = []
    if p.get("play"):
        label = "Open" if p["group"] in ("tools", "small") else "Play"
        links.append(f'<a class="pill lime" href="{e(p["play"])}">{label} <span class="vh">{e(p["name"])}</span><em aria-hidden="true">&nearr;</em></a>')
    if p.get("code"):
        links.append(f'<a class="pill line" href="{e(p["code"])}">Code <span class="vh">of {e(p["name"])}</span><em aria-hidden="true">&nearr;</em></a>')
    spec = [("Started", month(p["started"])), ("Type", gname[p["group"]]), ("Stack", ", ".join(p["stack"]))]
    if p.get("lang"):
        spec.append(("Language", p["lang"]))
    spec_html = "".join(f"<dt>{e(k)}</dt><dd>{e(v)}</dd>" for k, v in spec)
    hard = ""
    if p.get("hard"):
        hard = f'<p class="hard"><span class="s">The hard part:</span> {e(p["hard"])}</p>'
    about = f'<p class="about">{e(p["about"])}</p>' if p.get("about") else ""
    run = ""
    if p.get("run"):
        run = (
            '<div class="run"><div class="run-h"><span class="cap">Run it yourself</span>'
            '<button class="copy" type="button" hidden>Copy</button></div>'
            f'<pre tabindex="0" aria-label="Commands for {e(p["name"])}"><code>{e(p["run"])}</code></pre></div>'
        )
    return f'''
<details class="item" id="{e(p["id"])}" data-group="{e(p["group"])}">
  <summary>
    <span class="no">{num}</span>
    <span class="nm d">{name_html(p)}</span>
    <span class="ln">{e(p["line"])}</span>
    <span class="mo cap">{month(p["started"])}</span>
    <span class="tg" aria-hidden="true"></span>
  </summary>
  <div class="body">
    <div class="txt">{about}{hard}<div class="acts">{"".join(links)}</div></div>
    <div class="side"><dl class="spec">{spec_html}</dl>{run}</div>
  </div>
</details>'''


def timeline():
    first = min(p["started"] for p in projects)
    y0, m0 = map(int, first.split("-"))
    today = date.today()
    cols = []
    y, m = y0, m0
    while (y, m) <= (today.year, today.month):
        key = f"{y}-{m:02d}"
        here = [p for p in projects if p["started"] == key]
        chips = "".join(f'<li><a href="#{e(p["id"])}">{name_html(p)}</a></li>' for p in here)
        body = f'<ol>{chips}</ol>' if here else '<p class="none" aria-hidden="true">&ndash;</p>'
        count = f'<span class="n d">{len(here)}</span>'
        cols.append(f'<div class="col{" empty" if not here else ""}"><h3 class="cap">{MONTHS[m-1]} <span>{y}</span></h3>{count}{body}</div>')
        m += 1
        if m > 12:
            y, m = y + 1, 1
    return "".join(cols)


def stack():
    c = Counter(s for p in projects for s in p["stack"])
    top = [(k, v) for k, v in c.most_common() if v >= 2]
    mx = top[0][1]
    rows = []
    for k, v in top:
        used = ", ".join(p["name"] for p in projects if k in p["stack"])
        pct = round(v / mx * 100)
        rows.append(f'<li><span class="k">{e(k)}</span><span class="b b{pct // 5 * 5}" aria-hidden="true"></span><span class="v d">{v}</span><span class="u cap">{e(used)}</span></li>')
    return "".join(rows)


def css_bars():
    """Bar widths as classes, so no inline style attributes are needed."""
    return "\n".join(f".stack .b{w}{{--w:{w}%}}" for w in range(0, 101, 5))


# bar widths for the stack section, appended between markers in site.css
css_path = ROOT / "assets" / "css" / "site.css"
css = css_path.read_text(encoding="utf-8")
block = "/* bars:start (written by tools/build_page.py) */\n" + css_bars() + "\n/* bars:end */"
css = re.sub(r"/\* bars:start.*?/\* bars:end \*/", lambda _: block, css, flags=re.S)
css_path.write_text(css, encoding="utf-8")

def asset_version():
    """Short hash of the CSS and JS, so ?v= changes exactly when they change."""
    h = hashlib.sha1()
    for f in ("assets/css/site.css", "assets/js/early.js", "assets/js/site.js"):
        h.update((ROOT / f).read_bytes())
    return h.hexdigest()[:10]


VERSION = asset_version()

counts = Counter(p["group"] for p in projects)
filters = [f'<button class="f" type="button" aria-pressed="true" data-f="all"><span class="n d">{len(projects):02d}</span><span>All</span></button>']
for g in groups:
    filters.append(f'<button class="f" type="button" aria-pressed="false" data-f="{g["id"]}"><span class="n d">{counts[g["id"]]:02d}</span><span>{e(g["name"])}</span></button>')

items = "".join(item(i + 1, p) for i, p in enumerate(projects))
live = sum(1 for p in projects if p.get("play"))

HEAD = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{title}}</title>
<meta name="description" content="{{desc}}">
<meta name="theme-color" content="#0f110d">
<meta name="color-scheme" content="dark">
{{extra}}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/mona-sans-wdth-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-tight-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<script src="/assets/js/early.js?v={VERSION}"></script>
<link rel="stylesheet" href="/assets/css/site.css?v={VERSION}">
</head>
'''

BAR = f'''<header class="bar">
  <a class="home" href="https://jorven.de/" aria-label="Jorven, to jorven.de">{sig(width=60)}</a>
  <nav aria-label="Sections">
    <a href="/#index">Index</a>
    <a href="/#timeline">Timeline</a>
    <a href="/#stack">Stack</a>
  </nav>
</header>'''

desc = f"{len(projects)} games, tools and apps from Jorven's GitHub, with what each one does, what was hard and the commands to run it."
extra = f'''<link rel="canonical" href="{SITE}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Jorven">
<meta property="og:locale" content="en_GB">
<meta property="og:url" content="{SITE}">
<meta property="og:title" content="Jorven – all projects">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="INDEX in lime on dark green, with the name Jorven handwritten">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">
{json.dumps({"@context": "https://schema.org", "@type": "CollectionPage", "name": "Jorven – all projects", "url": SITE, "inLanguage": "en", "author": {"@type": "Person", "name": "Jorven", "url": "https://jorven.de/", "sameAs": ["https://github.com/hjorven"]}, "hasPart": [{"@type": "CreativeWork", "name": p["name"], "url": p.get("play") or p["code"]} for p in projects]}, ensure_ascii=False)}
</script>
'''

page = HEAD.replace("{title}", "Jorven – all projects").replace("{desc}", e(desc)).replace("{extra}", extra) + f'''<body>
<a class="skip" href="#index">Skip to the index</a>
{BAR}

<main id="top">
<section class="hero" aria-label="Intro">
  <canvas id="topo" aria-hidden="true"></canvas>
  <div class="top cap"><span>portfolio.jorven.de</span><span>The long version of <a href="https://jorven.de/">jorven.de</a></span></div>
  {sig(ident="sigHero")}
  <div class="in">
    <h1 class="d name">Index</h1>
    <div class="row">
      <p>{len(projects)} projects from my GitHub. What each one does, what was hard, and how to run it.</p>
      <div class="acts">
        <a class="pill lime" href="#index">Open the index <em aria-hidden="true">&darr;</em></a>
        <a class="pill line" href="https://jorven.de/">Just the best three <em aria-hidden="true">&nearr;</em></a>
      </div>
    </div>
  </div>
</section>

<section class="index" id="index" aria-labelledby="index-h">
  <div class="head">
    <h2 class="d" id="index-h">All projects</h2>
    <p class="cap">{live} of them run in the browser. Open a row for the details and the commands. Most of the games are in German.</p>
  </div>
  <div class="filters" role="group" aria-label="Show projects by type" hidden>{"".join(filters)}</div>
  <p class="vh" id="shown" role="status" aria-live="polite"></p>
  <div class="list">{items}
  </div>
</section>

<section class="timeline" id="timeline" aria-labelledby="tl-h">
  <div class="head">
    <h2 class="d" id="tl-h">When I started each one</h2>
    <p class="cap">By the month of my first commit in each repository.</p>
  </div>
  <div class="months">{timeline()}</div>
</section>

<section class="stack" id="stack" aria-labelledby="st-h">
  <div class="head">
    <h2 class="d" id="st-h">What they're made of</h2>
    <p class="cap">Tools and languages used in at least two projects, counted from the list above.</p>
  </div>
  <ul>{stack()}</ul>
</section>

<section class="contact" id="contact" aria-labelledby="ct-h">
  {sig(ident="sigFoot")}
  <div class="grid">
    <div>
      <h2 class="d" id="ct-h">Say hi</h2>
      <p>Found a bug, or want to know how something works? Write to me or open an issue in the repository.</p>
    </div>
    <div class="acts">
      <a class="pill ink" href="mailto:jorven@toern.org">jorven@toern.org</a>
      <a class="pill line" href="https://github.com/hjorven">GitHub <em aria-hidden="true">&nearr;</em></a>
      <a class="pill line" href="https://jorven.de/">jorven.de <em aria-hidden="true">&nearr;</em></a>
    </div>
  </div>
</section>
</main>

<footer>
  <span>Jorven, Berlin</span>
  <nav aria-label="Legal"><a href="https://jorven.de/datenschutz/" lang="de">Datenschutz</a><a href="https://github.com/hjorven/hjorven.github.io">Source of this page</a></nav>
</footer>
<script src="/assets/js/site.js?v={VERSION}"></script>
</body>
</html>
'''

notfound = HEAD.replace("{title}", "Not found – Jorven").replace("{desc}", "This page does not exist.").replace("{extra}", '<meta name="robots" content="noindex">\n') + f'''<body class="nf">
{BAR}
<main>
  <h1 class="d">404</h1>
  <p>This page does not exist. The index has every project.</p>
  <p class="acts"><a class="pill lime" href="/">Go to the index</a> <a class="pill line" href="https://jorven.de/">jorven.de</a></p>
</main>
</body>
</html>
'''

(ROOT / "index.html").write_text(page, encoding="utf-8")
(ROOT / "404.html").write_text(notfound, encoding="utf-8")

print(f"index.html: {len(projects)} projects, version {VERSION}")
