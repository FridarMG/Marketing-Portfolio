import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generate, navigation } from '../scripts/components.mjs';

test('published headers are in sync and only the matching destination is current', () => {
  generate({ check: true });
  const pages = JSON.parse(readFileSync(new URL('../scripts/pages.json', import.meta.url)));
  for (const path of Object.keys(pages)) {
    const html = navigation(pages, path);
    const links = [...html.matchAll(/href="([^"]+)"( aria-current="page")?/g)];
    const destinations = ['/', '/case-study/', '/case-study/uk-company-formation-seo/',
      '/case-study/legaltech-saas-marketing/', '/#contact'];
    assert.deepEqual(links.map(link => link[1]), destinations);
    assert.deepEqual(links.filter(link => link[2]).map(link => link[1]),
      destinations.filter(href => href === path));
  }
});

test('groups require visible children, escape labels and respect both levels of ordering', () => {
  const child = { navGroup: 'Insights', navLabel: 'Hidden' };
  const pages = {
    '/about/': { navLabel: 'About', navOrder: 3 },
    '/insights/': { navLabel: 'Insights', navOverview: 'All insights', navOrder: 1 },
    '/private/': { ...child, robots: 'follow, NOINDEX' },
    '/draft/': { ...child, published: false },
    '/redirect/': { ...child, redirect: '/about/' },
    '/alias/': { ...child, canonical: '/about/' },
    '/legal/': { title: 'Legal' },
  };
  assert.equal(navigation(pages, '/'), '<a href="/about/">About</a>');
  pages['/two/'] = { ...child, navLabel: 'Second', navOrder: 2 };
  pages['/one/'] = { ...child, navLabel: '<First> & best', navOrder: 1 };
  const html = navigation(pages, '/one/');
  assert.match(html, /All insights.*aria-current="page">&lt;First&gt; &amp; best.*Second.*About/s);
  assert.doesNotMatch(html, /Hidden/);
  pages['/about/'].navHref = '//example.org';
  assert.throws(() => navigation(pages, '/'), /Invalid navigation URL/);
});

test('check is read-only, generation is repeatable and preserves semantic content', t => {
  const directory = mkdtempSync(join(tmpdir(), 'headers-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  mkdirSync(join(directory, 'scripts'));
  mkdirSync(join(directory, 'public'));
  const file = join(directory, 'public/index.html');
  const template = readFileSync(new URL('../scripts/header.html', import.meta.url));
  writeFileSync(join(directory, 'scripts/header.html'), template);
  writeFileSync(join(directory, 'scripts/pages.json'), '{"/":{"navLabel":"Home"}}');
  const content = '<main><header>Article</header></main>';
  const original = '<head>\n\n  <!-- Structured Data --></head>\n<!-- GLOBAL HEADER START -->stale<!-- GLOBAL HEADER END -->' + content;
  writeFileSync(file, original);
  assert.throws(() => generate({ directory, check: true }), /Stale headers/);
  assert.equal(readFileSync(file, 'utf8'), original);
  generate({ directory });
  generate({ directory, check: true });
  assert.ok(readFileSync(file, 'utf8').endsWith(content));
  writeFileSync(file, content);
  assert.throws(() => generate({ directory }), /header slot/);
});
