
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { footerNavigation, generate, navigation } from '../scripts/components.mjs';

const pageFile = path => 'public' + (path === '/' ? '' : path) + '/index.html';

test('published headers are in sync and only the matching destination is current', () => {
  generate({ check: true });
  const pages = JSON.parse(readFileSync(new URL('../scripts/pages.json', import.meta.url)));
  for (const path of Object.keys(pages)) {
    const html = navigation(pages, path);
    const links = [...html.matchAll(/href="([^"]+)"( aria-current="page")?/g)];
    const destinations = ['/case-study', '/case-study/uk-company-formation-seo',
      '/case-study/legaltech-saas-marketing', '/resources',
      '/resources/technical-seo-audit-report-example', '/resources/nextjs-technical-seo-audit-example',
      '/resources/website-migration-seo-audit-example', '/#contact'];
    assert.deepEqual(links.map(link => link[1]), destinations);
    assert.deepEqual(links.filter(link => link[2]).map(link => link[1]),
      destinations.filter(href => href === path));
  }
});

test('groups require visible children, escape labels and respect both levels of ordering', () => {
  const child = { navGroup: 'Insights', navLabel: 'Hidden' };
  const pages = {
    '/about': { navLabel: 'About', navOrder: 3 },
    '/insights': { navLabel: 'Insights', navOverview: 'All insights', navOrder: 1 },
    '/private': { ...child, robots: 'follow, NOINDEX' },
    '/draft': { ...child, published: false },
    '/redirect': { ...child, redirect: '/about' },
    '/alias': { ...child, canonical: '/about' },
    '/legal': { title: 'Legal' },
  };
  assert.equal(navigation(pages, '/'), '<a href="/about">About</a>');
  pages['/two'] = { ...child, navLabel: 'Second', navOrder: 2 };
  pages['/one'] = { ...child, navLabel: '<First> & best', navOrder: 1 };
  const html = navigation(pages, '/one');
  assert.match(html, /All insights.*aria-current="page">&lt;First&gt; &amp; best.*Second.*About/s);
  assert.doesNotMatch(html, /Hidden/);
  pages['/about'].navHref = '//example.org';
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
  writeFileSync(join(directory, 'scripts/enquiry.html'), readFileSync(new URL('../scripts/enquiry.html', import.meta.url)));
  writeFileSync(join(directory, 'scripts/footer.html'), readFileSync(new URL('../scripts/footer.html', import.meta.url)));
  writeFileSync(join(directory, 'scripts/pages.json'), '{"/":{"navLabel":"Home","footerGroup":"About"}}');
  const content = '<main><header>Article</header></main>';
  const original = '<head>\n\n  <!-- Structured Data --></head>\n<!-- GLOBAL HEADER START -->stale<!-- GLOBAL HEADER END -->' + content + '\n<!-- GLOBAL FOOTER START --><!-- GLOBAL FOOTER END -->\n<!-- GLOBAL ENQUIRY START --><!-- GLOBAL ENQUIRY END -->';
  writeFileSync(file, original);
  assert.throws(() => generate({ directory, check: true }), /Stale components/);
  assert.equal(readFileSync(file, 'utf8'), original);
  generate({ directory });
  generate({ directory, check: true });
  assert.ok(readFileSync(file, 'utf8').includes(content));
  generate({ directory, year: 2030 });
  const next = readFileSync(file, 'utf8');
  assert.match(next, /© 2030 Fridar Gichuki/);
  generate({ directory, year: 2030 });
  assert.equal(readFileSync(file, 'utf8'), next);
  writeFileSync(file, next.replace('<!-- GLOBAL FOOTER START -->', ''));
  assert.throws(() => generate({ directory }), /footer slot/);
  writeFileSync(file, content);
  assert.throws(() => generate({ directory }), /header slot/);
});

test('footer includes only explicitly assigned pages and preserves labels and ordering', () => {
  const pages = {
    '/work': { navLabel: 'Work', navOverview: 'All work', footerGroup: 'Explore', footerOrder: 0 },
    '/second': { navLabel: 'Second', navGroup: 'Work', navOrder: 2 },
    '/first': { navLabel: 'First', navGroup: 'Work', navOrder: 1, footerGroup: 'Explore', footerLabel: 'First & best' },
    '/hidden': { navLabel: 'Hidden', navGroup: 'Work', footerGroup: false },
    '/header-only': { navLabel: 'Header only' },
  };
  const html = footerNavigation(pages, '/first');
  assert.match(html, /Explore.*Work.*href="\/first" aria-current="page">First &amp; best/s);
  assert.doesNotMatch(html, /Second|Hidden|Header only|Expertise|Legal|About/);
  assert.match(navigation(pages, '/'), /Hidden/);
  pages['/second'].footerGroup = 'Explore';
  pages['/second'].footerOrder = -1;
  assert.match(footerNavigation(pages, '/'), /Second.*First/s);
});

test('Expertise appears only when a designated page is published and indexable', () => {
  const item = { footerGroup: 'Expertise', title: 'Example' };
  const pages = {
    '/draft': { ...item, published: false },
    '/redirect': { ...item, redirect: '/' },
    '/alias': { ...item, canonical: '/' },
    '/hidden': { ...item, robots: 'NOINDEX, follow' },
  };
  assert.equal(footerNavigation(pages, '/'), '');
  pages['/draft'].published = true;
  const html = footerNavigation(pages, '/');
  assert.match(html, /<h2>Expertise<\/h2>.*href="\/draft">Example/s);
  assert.equal(html.match(/<li>/g).length, 1);
});

test('source footer links resolve to registered pages and appear once per eligible file', () => {
  const pages = JSON.parse(readFileSync(new URL('../scripts/pages.json', import.meta.url)));
  for (const path of Object.keys(pages)) {
    const html = readFileSync(new URL('../' + pageFile(path), import.meta.url), 'utf8');
    if (pages[path].canonical && pages[path].canonical !== path) {
      assert.doesNotMatch(html, /GLOBAL FOOTER/);
      continue;
    }
    assert.equal(html.match(/<!-- GLOBAL FOOTER START -->/g)?.length, 1);
    assert.equal(html.match(/<!-- GLOBAL FOOTER END -->/g)?.length, 1);
    assert.doesNotMatch(html, /footer-policy-links|site-footer|footer-row/);
    const links = [...footerNavigation(pages, path).matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    assert.equal(links.length, new Set(links).size);
    assert.ok(links.includes('/'));
    assert.deepEqual(links.filter(link => link.startsWith('/resources')), ['/resources']);
    assert.ok(links.includes('/sitemap'));
    for (const href of links) assert.ok(pages[href]);
  }
});

test('both builds split styles while keeping sitemap and caching policies separate', async t => {
  const { cpSync, existsSync, readdirSync, symlinkSync } = await import('node:fs');
  const { execFileSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const root = mkdtempSync(join(tmpdir(), 'footer-stage-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  symlinkSync(new URL('../node_modules', import.meta.url), join(root, 'node_modules'), 'dir');
  for (const entry of ['scripts', 'public', 'public/assets/css', 'public/assets/social', 'public/assets/icons.svg', 'staging/build.mjs']) {
    cpSync(new URL('../' + entry, import.meta.url), join(root, entry), {
      recursive: true, filter: file => !String(file).endsWith('/public/assets'),
    });
  }
  execFileSync(process.execPath, ['staging/build.mjs'], { cwd: root });
  const output = join(root, 'staging/.wrangler/staging-public');
  for (const name of ['sitemap', 'sitemap.xml', 'robots.txt']) assert.ok(!existsSync(join(output, name)));
  const source = readFileSync(join(root, 'public/index.html'), 'utf8');
  const staged = readFileSync(join(output, 'index.html'), 'utf8');
  assert.match(source, /href="\/sitemap"/);
  assert.doesNotMatch(staged, /\/sitemap|<li>\s*<\/li>/);
  assert.match(staged, /href="\/advertising-disclosure"/);
  const { createHash } = await import('node:crypto');
  execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root });
  const production = join(root, '.wrangler/production-public');
  assert.match(readFileSync(join(production, 'index.html'), 'utf8'), /href="\/sitemap"/);
  assert.ok(existsSync(join(production, 'sitemap/index.html')));
  assert.ok(existsSync(join(production, 'sitemap.xml')));
  execFileSync('python3', [fileURLToPath(new URL('./sitemap.py', import.meta.url)), production]);
  const sprite = readFileSync(join(root, 'public/assets/icons.svg'));
  const digest = createHash('sha256').update(sprite).digest('hex').slice(0, 12);
  const icons = `/assets/icons-${digest}.svg`;
  const inspect = output => {
    assert.deepEqual(readFileSync(join(output, icons)), sprite);
    const urls = new Set();
    const shared = new Set();
    for (const file of readdirSync(output, { recursive: true }).filter(f => f.endsWith('.html'))) {
      const html = readFileSync(join(output, file), 'utf8');
      const head = html.split('</head>')[0];
      for (const id of ['cookie-settings', 'cookie-banner', 'cookie-dialog']) {
        assert.equal(html.split('id="' + id + '"').length, 2, file);
      }
      // Keep consent keyboard-accessible without overlaying the page.
      assert.match(html, /<body[^>]*>\s*<aside id="cookie-banner"/, file);
      assert.doesNotMatch(head, /#cookie-banner[^{]*\{[^}]*position:(?:fixed|sticky)/, file);
      assert.match(head, /#cookie-banner button:not\(:last-child\)\{flex:1 1 6rem/, file);
      assert.doesNotMatch(html, /<input[^>]+name="marketing"/, file);
      assert.match(head, /gtag\('consent', 'default'/, file);
      assert.doesNotMatch(head, /icons-.*?\.svg/);
      const sourceHtml = readFileSync(join(root, 'public', file), 'utf8');
      assert.equal(html.split(icons + '#').length, sourceHtml.split('/assets/icons.svg#').length, file);
      for (const [, href] of html.matchAll(/<use href="([^"]+)"/g)) {
        assert.ok(href.startsWith(icons + '#'), file);
      }
      assert.match(head, /\.global-header\{position:sticky/, file);
      assert.doesNotMatch(head, /\.enquiry-card\{/, file);
      const shortIndex = ['case-study/index.html', 'sitemap/index.html'].includes(file);
      if (shortIndex) assert.match(head, /\.global-footer-panel\{/);
      else assert.doesNotMatch(head, /\.global-footer-panel\{/);
      const links = [...head.matchAll(/<link rel="stylesheet" href="([^"]+)" media="print" onload="[^"]+">/g)];
      assert.ok(links.some(([, url]) => url.includes('global-navigation-')), file);
      for (const [, url] of links) {
        urls.add(url);
        const css = readFileSync(join(output, url), 'utf8');
        const hash = createHash('sha256').update(css).digest('hex').slice(0, 12);
        assert.ok(url.endsWith('-' + hash + '.css'), url);
        assert.ok(head.includes(`<noscript><link rel="stylesheet" href="${url}"></noscript>`), file);
        if (url.includes('global-navigation-')) {
          if (!shortIndex) shared.add(url);
          assert.match(css, /\.enquiry-card:modal/);
          if (!shortIndex) assert.match(css, /\.global-footer-panel/);
        }
      }
    }
    assert.equal(shared.size, 1);
    return urls;
  };
  const urls = inspect(production);
  assert.deepEqual(inspect(output), urls);
  const headers = readFileSync(join(production, '_headers'), 'utf8');
  assert.ok(headers.startsWith(readFileSync(join(root, 'public/_headers'), 'utf8')));
  assert.ok(headers.includes(icons + '\n  Cache-Control: public, max-age=31536000, immutable'));
  assert.equal(headers.match(/^\/assets\/css\//gm)?.length, urls.size);
  for (const url of urls) {
    assert.ok(headers.includes(url + '\n  Cache-Control: public, max-age=31536000, immutable'), url);
  }
  assert.doesNotMatch(readFileSync(join(output, '_headers'), 'utf8'), /\/assets\/css\//);
  assert.match(staged, /\.hero-copy\{/);
  assert.doesNotMatch(staged, /\.pricing-card\{/);
});

test('Contact uses one shared form and the former page redirects to the inline fallback', () => {
  const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const pages = JSON.parse(read('scripts/pages.json'));
  assert.ok(!pages['/contact']);
  assert.ok(!pages['/contact/']);
  assert.doesNotMatch(read('public/sitemap.xml'), /\/contact(?:\/|<)/);
  const redirects = read('public/_redirects').split('\n');
  for (const legacy of ['/contact', '/contact/', '/contact/index.html']) {
    assert.ok(redirects.includes(legacy + ' /#contact 301'));
  }
  for (const [path, page] of Object.entries(pages)) {
    const html = read(pageFile(path));
    if (page.canonical && page.canonical !== path) {
      assert.doesNotMatch(html, /growth-enquiry/);
      continue;
    }
    assert.doesNotMatch(html, /href="[^"]*\/contact(?:\/|")/);
    assert.match(html, /class="global-contact" href="\/#contact"/);
    assert.equal(html.match(/id="growth-enquiry"/g)?.length, 1);
    assert.equal(html.match(/src="\/assets\/js\/enquiry.js"/g)?.length, 1);
    assert.equal(/<dialog id="enquiry-dialog"[^>]* open>/.test(html), path === '/');
    assert.match(html, /method="post" action="\/api\/enquiry"/);
    assert.match(html, /href="https:\/\/calendar.app.google\/jtToARdxrxVsJtiP8"/);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, path);
  }
});

test('page registry uses canonical paths without trailing slashes', () => {
  const pages = JSON.parse(readFileSync(new URL('../scripts/pages.json', import.meta.url)));
  assert.ok(pages['/']);
  for (const path of Object.keys(pages)) {
    assert.match(path, /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/);
  }
});
