import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import staging from '../staging/worker.mjs';

test('reject inline shapes, indirect SVG sources, unknown symbols and duplicates', () => {
  execFileSync('python3', ['-B', '-c', `
from scripts.icons import check, symbols
for source in ['<svg><rect/></svg>', '<polygon points="0,0"/>', 'data:image/svg+xml;base64,',
               'document.createElementNS(ns, "path")', '<svg><use href="/assets/icons.svg#missing"></use></svg>']:
    try:
        check(source, {'menu'})
    except ValueError:
        continue
    raise AssertionError(source)
for name in ('menu', 'copy'):
    xml = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="menu"><path d="M1 1"/></symbol>'
    try:
        symbols(xml + f'<symbol id="{name}"><path d="M1 1"/></symbol></svg>')
    except ValueError:
        continue
    raise AssertionError(name)
`]);
});

test('only successful versioned SVGs allow private immutable caching and compression on staging', async () => {
  const sprite = '/assets/icons-0123456789ab.svg';
  for (const [path, status, type, cache] of [
    [sprite, 200, 'image/svg+xml; charset=utf-8', true],
    [sprite, 404, 'image/svg+xml', false],
    [sprite, 200, 'text/html', false],
    ['/assets/icons.svg', 200, 'image/svg+xml', false],
  ]) {
    const response = await staging.fetch(new Request('https://example.org' + path), {
      ASSETS: { fetch: () => new Response(null, { status, headers: { 'Content-Type': type } }) },
    });
    assert.equal(response.headers.get('Cache-Control'), cache
      ? 'private, max-age=31536000, immutable'
      : 'private, no-store, no-transform');
  }
});
