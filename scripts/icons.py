"""Validate the sprite and every source that can emit website markup."""
from pathlib import Path
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SPRITE = ROOT / 'public/assets/icons.svg'
NS = '{http://www.w3.org/2000/svg}'
NAME = r'[a-z][a-z0-9]*(?:-[a-z0-9]+)*'
GRAPHICS = re.compile(
    r'<(?:path|rect|circle|ellipse|line|polyline|polygon|g|defs|symbol|marker|pattern|'
    r'clipPath|mask|linearGradient|radialGradient|stop|image|filter|text|foreignObject)\b'
    r'|data:\s*image(?:/|%2f)svg|createElementNS\s*\(', re.I)
WRAPPER = re.compile(
    r'<svg\b[^>]*>\s*(?:<title\b[^>]*>[^<]*</title>\s*)?(?:<desc\b[^>]*>[^<]*</desc>\s*)?'
    r'(?:<use href="/assets/icons\.svg#' + NAME + r'"></use>\s*)+</svg>')


def fingerprint(node):
    attributes = tuple(sorted((k, v) for k, v in node.items() if k != 'id'))
    return node.tag, attributes, (node.text or '').strip(), tuple(map(fingerprint, node))


def symbols(xml):
    root = ET.fromstring(xml)
    ids = [node.get('id') for node in root.iter() if 'id' in node.attrib]
    if root.tag != NS + 'svg' or not len(root) or len(ids) != len(set(ids)):
        raise ValueError('Invalid SVG root or repeated ID')
    names = {}
    for symbol in root:
        name = symbol.get('id', '')
        if symbol.tag != NS + 'symbol' or not re.fullmatch(NAME, name) or not len(symbol):
            raise ValueError(f'Invalid symbol {name}')
        key = fingerprint(symbol)
        if key in names:
            raise ValueError(f'Duplicate symbols {names[key]} and {name}')
        names[key] = name
    for target in re.findall(r'url\(#([^)]+)\)', xml):
        if target not in ids:
            raise ValueError(f'Missing SVG definition {target}')
    return set(names.values())


def check(source, names):
    if GRAPHICS.search(source):
        raise ValueError('Inline SVG or data URI')
    if re.search(r'<(?:svg|use)\b|<link\b[^>]*icons(?:-[\da-f]+)?\.svg', WRAPPER.sub('', source), re.I):
        raise ValueError('Use only svg wrappers with canonical sprite references')
    for name in re.findall(r'/assets/icons\.svg#([\w-]+)', source):
        if name not in names:
            raise ValueError(f'Unknown icon {name}')


if __name__ == '__main__':
    xml = SPRITE.read_text()
    if re.search(r'>\s+<', xml):
        raise SystemExit('Minify whitespace between sprite elements')
    names = symbols(xml)
    extensions = {'.html', '.htm', '.css', '.js', '.mjs', '.ts', '.jsx', '.tsx',
                  '.py', '.hbs', '.njk', '.json', '.vue', '.svelte'}
    files = [ROOT / 'worker.mjs']
    for folder in ('public', 'scripts', 'staging'):
        files.extend((ROOT / folder).rglob('*'))
    for file in files:
        if '.wrangler' in file.parts or file in (SPRITE, Path(__file__).resolve()) or not file.is_file():
            continue
        if file.suffix.lower() in {'.svg', '.svgz'}:
            raise SystemExit(f'Unexpected second SVG file {file}')
        if file.suffix.lower() in extensions:
            try:
                check(file.read_text(), names)
            except ValueError as error:
                raise SystemExit(f'{file}: {error}') from error
