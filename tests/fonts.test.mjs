import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import staging from '../staging/worker.mjs';

const dir = 'public/assets/fonts';
const files = readdirSync(dir).filter(name => /\.(?:woff2?|[ot]tf)$/i.test(name));
const url = '/assets/fonts/' + files[0];

test('one content-addressed Montserrat font is preloaded and reused on every page', () => {
  const bytes = readFileSync('public' + url);
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  assert.deepEqual(files, [`montserrat-${hash}.woff2`]);
  assert.equal(bytes.toString('ascii', 0, 4), 'wOF2');
  assert.ok(readFileSync('public/_headers', 'utf8').includes(
    url + '\n  Cache-Control: public, max-age=31536000, immutable'));
  for (const file of readdirSync('public', {recursive: true}).filter(f => f.endsWith('.html'))) {
    const html = readFileSync('public/' + file, 'utf8');
    const head = html.split('</head>')[0];
    assert.equal(head.match(/as="font"/g)?.length, 1, file);
    assert.ok(head.includes(`<link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin>`), file);
    const faces = head.match(/@font-face\s*\{[^}]*url\([^}]+\}/g);
    assert.ok(faces?.length, file);
    for (const face of faces) {
      assert.ok(face.includes(`url("${url}") format("woff2")`), file);
      assert.match(face, /font-display: swap/);
    }
  }
});

test('staging allows private caching only for successful versioned font responses', async () => {
  for (const [path, status] of [[url, 200], [url, 404], ['/assets/fonts/example.woff2', 200], ['/api/enquiry', 503]]) {
    const response = await staging.fetch(new Request('https://example.org' + path), {
      ASSETS: { fetch: () => new Response(null, {status}) },
    });
    assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
    assert.equal(response.headers.get('Cache-Control'), path === url && status === 200
      ? 'private, max-age=31536000, immutable, no-transform'
      : 'private, no-store, no-transform');
  }
});

test('only successful hashed CSS responses get private immutable caching on staging', async () => {
  const css = '/assets/css/global-navigation-0123456789ab.css';
  for (const [path, status, type, cache] of [
    [css, 200, 'text/css; charset=utf-8', true],
    [css, 404, 'text/css', false],
    [css, 200, 'text/plain', false],
    ['/assets/css/base.css', 200, 'text/css', false],
  ]) {
    const response = await staging.fetch(new Request('https://example.org' + path), {
      ASSETS: { fetch: () => new Response(null, { status, headers: { 'Content-Type': type } }) },
    });
    assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
    assert.equal(response.headers.get('Cache-Control'), cache
      ? 'private, max-age=31536000, immutable, no-transform'
      : 'private, no-store, no-transform');
  }
});
