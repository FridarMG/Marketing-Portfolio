"""Render static metadata. Run with --check to detect stale or missing pages."""
import json
import re
import sys
from datetime import date
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
PAGES = json.loads((ROOT / 'scripts/pages.json').read_text())
SITE = 'https://fridargichuki.com'
INDEX = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'

FONT = '/assets/fonts/montserrat-a158c1a5663f.woff2'


def font_styles(path):
    # Scope SemiBold to the homepage hero so other homepage elements
    # requesting 600 keep their historical match to Bold.
    faces = []
    for weight in (400, 600, 700):
        family = 'Montserrat Hero' if path == '/' and weight == 600 else 'Montserrat'
        faces.append(
            f'@font-face {{ font-family: {family}; src: url("{FONT}") format("woff2"); '
            f'font-weight: {weight}; font-variation-settings: "wght" {weight}; font-display: swap; }}')
        # Width ratios measured against Arial using the site's text. Montserrat
        # v9 ascent/descent are 968/251 units per em, with zero line gap.
        scale = {400: 1.1315, 600: 1.0830, 700: 1.1026}[weight]
        local = 'local("Arial")' if weight == 400 else 'local("Arial Bold"), local("Arial-BoldMT")'
        faces.append(
            f'@font-face {{ font-family: "{family} Fallback"; src: {local}; '
            f'font-weight: {weight}; size-adjust: {scale:.2%}; ascent-override: {0.968/scale:.2%}; '
            f'descent-override: {0.251/scale:.2%}; line-gap-override: 0%; font-display: swap; }}')
    return ['<style>', *['  ' + face for face in faces], '</style>']


def public_url(path):
    return SITE + path.rstrip('/')


def indexable(path, page):
    return (page.get('published') is not False and not page.get('redirect')
            and page.get('canonical', path) == path
            and not re.search(r'\b(noindex|none)\b', page.get('robots', INDEX), re.I))


def sitemap_entry(path, page):
    published = page['datePublished']
    modified = page.get('dateModified', published)
    for value in (published, modified):
        day = date.fromisoformat(value)
        if value != day.isoformat() or day > date.today():
            raise ValueError(f'Invalid or future date for {path}: {value}')
    if modified < published:
        raise ValueError(f'Modification before publication: {path}')
    frequency, priority = page['changefreq'], page['priority']
    if frequency not in ('always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'):
        raise ValueError(f'Invalid changefreq for {path}')
    if not re.fullmatch(r'0(?:\.\d+)?|1(?:\.0+)?', priority):
        raise ValueError(f'Invalid priority for {path}')
    return (f'  <url>\n    <loc>{escape(SITE + path)}</loc>\n'
            f'    <lastmod>{modified}</lastmod>\n'
            f'    <changefreq>{frequency}</changefreq>\n'
            f'    <priority>{priority}</priority>\n  </url>')


def page_schema(path, page):
    data = {'@context': 'https://schema.org', '@type': 'WebPage',
            'url': SITE + path, 'name': page['title'], 'description': page['description'],
            'inLanguage': 'en-GB', 'datePublished': page['datePublished']}
    if 'dateModified' in page:
        data['dateModified'] = page['dateModified']
    payload = json.dumps(data, ensure_ascii=False).replace('<', r'\u003c')
    return f'<script type="application/ld+json" id="page-schema">{payload}</script>'


def render(path, page, old):
    canonical = page.get('canonical', path)
    target = PAGES[canonical]
    preview = page if 'image' in page else target if 'image' in target else PAGES['/']
    image = preview['image']
    if not image.startswith('/assets/') or not (PUBLIC / image[1:]).is_file():
        raise ValueError(image)
    title, description = escape(page['title']), escape(page['description'])
    social = dict(title=title, description=description, image=SITE + escape(image),
                  **{'image:alt': escape(preview['alt'])})
    og = {'type': escape(page.get('type', 'website')), 'locale': 'en_GB',
          'site_name': 'Fridar Gichuki', **social, 'url': public_url(canonical)}
    twitter = {'card': 'summary_large_image', **social}
    # Replace only the generated WebPage block. Keep additional JSON-LD verbatim.
    scripts = re.findall(r'<script\b.*?</script>', old, re.S)
    schema = [s for s in scripts if 'application/ld+json' in s and 'id="page-schema"' not in s]
    if indexable(path, page):
        schema.insert(0, page_schema(path, page))
    styles = re.findall(r'<link rel="stylesheet"[^>]*>', old)
    theme = re.findall(r'<meta [^>]*name="theme-color"[^>]*>', old)
    refresh = re.findall(r'<meta http-equiv="refresh"[^>]*>', old)
    icons = []
    for size in (16, 32, 180, 192):
        rel = 'apple-touch-icon' if size == 180 else 'icon'
        icons.append(f'<link rel="{rel}" type="image/png" sizes="{size}x{size}" href="/assets/icon-{size}.png">')
    sections = {
        'Document Settings': ['<meta charset="utf-8">',
                              '<meta name="viewport" content="width=device-width, initial-scale=1">'],
        'Core Meta': [f'<title>{title}</title>', f'<meta name="description" content="{description}">', *theme],
        'Indexing and Canonicalisation': [
            f'<meta name="robots" content="{escape(page.get("robots", INDEX))}">',
            f'<link rel="canonical" href="{public_url(canonical)}">', *refresh],
        'Open Graph': [f'<meta property="og:{k}" content="{v}">' for k, v in og.items()],
        'Twitter / X': [f'<meta name="twitter:{k}" content="{v}">' for k, v in twitter.items()],
        'Favicons and Brand Assets': icons,
        'Resource Hints': [f'<link rel="preload" href="{FONT}" as="font" type="font/woff2" crossorigin>'],
        'Stylesheets': [*font_styles(path), *styles],
        'Structured Data': schema,
        'Analytics and Tracking': [],  # Cloudflare handles production analytics at the edge.
    }
    blocks = ['\n  '.join([f'<!-- {label} -->', *tags]) for label, tags in sections.items()]
    other = [s for s in scripts if 'application/ld+json' not in s]
    if other:
        blocks.append('\n  '.join(['<!-- Page Scripts -->', *other]))
    return '<head>\n  ' + '\n\n  '.join(blocks) + '\n</head>'


def update(file, content):
    if file.read_text() != content:
        if '--check' in sys.argv:
            raise SystemExit(f'Stale metadata in {file}')
        file.write_text(content)


files = {
    ('/' + f.relative_to(PUBLIC).as_posix()[:-len('index.html')]).rstrip('/') or '/': f
    for f in PUBLIC.rglob('index.html')
}
if files.keys() != PAGES.keys():
    raise SystemExit(f'Check page registrations: {files.keys() ^ PAGES.keys()}')
for field in ('title', 'description'):
    values = [p[field].strip() for p in PAGES.values()]
    if not all(values) or len(set(values)) != len(values):
        raise SystemExit(f'Missing or duplicate {field}')
redirects = {line.split()[0] for line in (PUBLIC / '_redirects').read_text().splitlines()
             if line.strip() and not line.startswith('#')}
entries = []
for path, page in PAGES.items():
    file = files[path]
    source = re.sub(r'<html lang="[^"]+">', '<html lang="en-GB">', file.read_text())
    head = re.search(r'<head>.*?</head>', source, re.S)[0]
    if indexable(path, page):
        if path in redirects or re.search(r"""http-equiv=["']refresh""", head, re.I):
            raise SystemExit(f'Redirect listed as indexable: {path}')
        entries.append((path == "/", sitemap_entry(path, page)))
    update(file, source.replace(head, render(path, page, head)))
update(PUBLIC / 'sitemap.xml', '\n'.join([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    # Retain the original ordering, including the homepage last.
    *(entry for _, entry in sorted(entries)), '</urlset>', '']))
