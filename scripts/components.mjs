import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const block = /<!-- GLOBAL HEADER START -->[\s\S]*?<!-- GLOBAL HEADER END -->/g;
const stylesheet = '<link rel="stylesheet" href="/assets/css/global-navigation.css">';
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function eligible(path, page) {
  return page.published !== false && !page.redirect && (!page.canonical || page.canonical === path)
    && !/\b(?:noindex|none)\b/i.test(page.robots);
}

export function navigation(pages, current) {
  const items = Object.entries(pages)
    .filter(([path, page]) => eligible(path, page) && page.navLabel)
    .map(([path, page]) => ({ ...page, href: page.navHref ?? path }))
    .sort((a, b) => (a.navOrder ?? 999) - (b.navOrder ?? 999));

  function link(item, label = item.navLabel) {
    if (!/^\/(?!\/)[a-z0-9/#-]*$/.test(item.href)) throw Error('Invalid navigation URL: ' + item.href);
    const style = item.navButton ? ' class="global-contact"' : '';
    const active = item.href === current ? ' aria-current="page"' : '';
    return `<a${style} href="${item.href}"${active}>${escape(label)}</a>`;
  }

  const markup = [];
  for (const item of items) {
    if (item.navGroup) continue;
    if (!item.navOverview) {
      markup.push(link(item));
      continue;
    }
    const children = items.filter(child => child.navGroup === item.navLabel);
    if (!children.length) continue;
    const links = [link(item, item.navOverview), ...children.map(child => link(child))];
    markup.push(`<details class="global-dropdown" name="primary-navigation">
        <summary>${escape(item.navLabel)}</summary>
        <ul class="global-dropdown-menu">
          ${links.map(anchor => '<li>' + anchor + '</li>').join('\n          ')}
        </ul>
      </details>`);
  }
  return markup.join('\n      ');
}

export function generate({ directory = root, check = false } = {}) {
  const read = name => readFileSync(join(directory, 'scripts', name), 'utf8');
  const pages = JSON.parse(read('pages.json'));
  const template = read('header.html').trim();
  if (template.split('{{NAVIGATION}}').length !== 2 || !template.match(block)) {
    throw Error('Invalid header template');
  }
  const source = join(directory, 'public');
  const paths = readdirSync(source, { recursive: true })
    .filter(file => file.split(sep).at(-1) === 'index.html')
    .map(file => '/' + file.slice(0, -'index.html'.length).replaceAll(sep, '/'));
  if (paths.length !== Object.keys(pages).length || paths.some(path => !pages[path])) {
    throw Error('Check page registrations in scripts/pages.json');
  }
  const changes = new Map();
  for (const path of paths) {
    if (!eligible(path, pages[path])) continue;
    const file = join(source, path, 'index.html');
    const html = readFileSync(file, 'utf8');
    if (html.match(block)?.length !== 1) throw Error('Expected one header slot in ' + file);
    const header = template.replace('{{NAVIGATION}}', () => navigation(pages, path));
    const updated = html.replace(block, () => header)
      .replace(/^[ \t]*<link\b[^>]*href=["'][^"']*\/global-navigation\.css(?:\?[^"']*)?["'][^>]*>\n/gm, '')
      .replace('\n\n  <!-- Structured Data -->', '\n  ' + stylesheet + '\n\n  <!-- Structured Data -->');
    if (updated.split('global-navigation.css').length !== 2 ||
        updated.split('aria-label="Main navigation"').length !== 2 || updated.includes('class="site-header"')) {
      throw Error('Check header and generated head in ' + file);
    }
    if (updated !== html) changes.set(file, updated);
  }
  if (check && changes.size) {
    throw Error('Stale headers. Run node scripts/components.mjs for ' +
      [...changes.keys()].map(file => relative(directory, file)).join(', '));
  }
  for (const [file, html] of changes) writeFileSync(file, html);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  generate({ check: process.argv.includes('--check') });
}
