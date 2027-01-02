"""Check the production artifact independently of the metadata generator."""
import json
import re
import sys
from datetime import date
from pathlib import Path
from xml.etree import ElementTree

root = Path(sys.argv[1])
site = 'https://fridargichuki.com'
ns = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
xml = ElementTree.parse(root / 'sitemap.xml').getroot()
assert xml.tag == ns + 'urlset'
assert f'Sitemap: {site}/sitemap.xml' in (root / 'robots.txt').read_text()
entries = {}
for item in xml:
    assert item.tag == ns + 'url'
    assert [child.tag for child in item] == [
        ns + key for key in ('loc', 'lastmod', 'changefreq', 'priority')]
    url, modified, frequency, priority = (child.text for child in item)
    assert url not in entries and url.startswith(site + '/'), url
    assert url == site + '/' or not url.endswith('/'), url
    assert frequency in ('always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never')
    assert 0 <= float(priority) <= 1
    entries[url] = modified

pages = json.loads((root.parents[1] / 'scripts/pages.json').read_text())
for path, page in pages.items():
    html = (root / path.lstrip('/') / 'index.html').read_text()
    url = site + path
    canonical, = re.findall(r'<link rel="canonical" href="([^"]+)"', html)
    robots, = re.findall(r'<meta name="robots" content="([^"]+)"', html)
    if (page.get('published') is False or page.get('redirect')
            or page.get('canonical', path) != path or re.search(r'\b(noindex|none)\b', robots, re.I)):
        assert url not in entries, url
        continue
    # The site's bare origin and its explicit root path identify the same page.
    assert (site + '/' if canonical == site else canonical) == url, url
    block, = re.findall(r'<script type="application/ld\+json" id="page-schema">(.*?)</script>', html)
    schema = json.loads(block)
    assert schema['url'] == url and schema['@type'] == 'WebPage', url
    assert schema['datePublished'] == page['datePublished'], url
    assert schema.get('dateModified') == page.get('dateModified'), url
    lastmod = entries.pop(url)
    assert lastmod == schema.get('dateModified', schema['datePublished']), url
    assert date.fromisoformat(schema['datePublished']) <= date.fromisoformat(lastmod) <= date.today(), url
assert not entries, entries
