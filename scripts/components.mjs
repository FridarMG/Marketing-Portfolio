import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const enquiryBlock = /<!-- GLOBAL ENQUIRY START -->[\s\S]*?<!-- GLOBAL ENQUIRY END -->/g;
const footerBlock = /<!-- GLOBAL FOOTER START -->[\s\S]*?<!-- GLOBAL FOOTER END -->/g;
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
    .flatMap(([path, page]) => {
      const links = [{ ...page, href: page.navHref ?? path }];
      if (page.navAction) links.push({ ...page.navAction, href: page.navAction.navHref });
      return links;
    })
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

const footerGroups = ['About', 'Expertise', 'Portfolio', 'Legal'];

export function footerNavigation(pages, current) {
  const groups = new Map(footerGroups.map(name => [name, []]));
  const inherited = new Map(Object.values(pages)
    .filter(page => page.navLabel && page.navOverview && page.footerGroup)
    .map(page => [page.navLabel, page.footerGroup]));

  for (const [path, page] of Object.entries(pages)) {
    if (!eligible(path, page)) continue;
    const group = page.footerGroup ?? inherited.get(page.navGroup);
    if (!group) continue;
    const label = page.footerLabel ?? page.navLabel ?? page.title;
    if (!groups.has(group) || !label?.trim() || !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(path)) {
      throw Error('Invalid footer entry for ' + path);
    }
    const order = page.footerOrder ?? page.navOrder ?? 999;
    const active = current === path ? ' aria-current="page"' : '';
    groups.get(group).push({ order, html: `<li><a href="${path}"${active}>${escape(label)}</a></li>` });
  }

  const sections = [];
  for (const [group, links] of groups) {
    if (!links.length) continue;
    links.sort((a, b) => a.order - b.order);
    sections.push(`<div>
        <h2>${escape(group)}</h2>
        <ul>
          ${links.map(link => link.html).join('\n          ')}
        </ul>
      </div>`);
  }
  return sections.join('\n      ');
}

export function generate({ directory = root, check = false, year = new Date().getUTCFullYear() } = {}) {
  const read = name => readFileSync(join(directory, 'scripts', name), 'utf8');
  const pages = JSON.parse(read('pages.json'));
  const template = read('header.html').trim();
  if (template.split('{{NAVIGATION}}').length !== 2 || !template.match(block)) {
    throw Error('Invalid header template');
  }
  const enquiryTemplate = read('enquiry.html').trim();
  if (!enquiryTemplate.match(enquiryBlock) || enquiryTemplate.split('{{INLINE}}').length !== 2) {
    throw Error('Invalid enquiry template');
  }
  const footerTemplate = read('footer.html').trim();
  if (!footerTemplate.match(footerBlock) ||
      ['{{GROUPS}}', '{{YEAR}}', '{{TOP}}'].some(token => footerTemplate.split(token).length !== 2)) {
    throw Error('Invalid footer template');
  }
  const source = join(directory, 'public');
  const paths = readdirSync(source, { recursive: true })
    .filter(file => file.split(sep).at(-1) === 'index.html')
    .map(file => ('/' + file.slice(0, -'index.html'.length)
    .replaceAll(sep, '/')).replace(/\/+$/, '') || '/');
  if (paths.length !== Object.keys(pages).length || paths.some(path => !pages[path])) {
    throw Error('Check page registrations in scripts/pages.json');
  }
  const changes = new Map();
  for (const path of paths) {
    if (!eligible(path, pages[path])) continue;
    const file = join(source, path, 'index.html');
    const html = readFileSync(file, 'utf8');
    if (html.match(block)?.length !== 1) throw Error('Expected one header slot in ' + file);
    if (html.match(footerBlock)?.length !== 1) throw Error('Expected one footer slot in ' + file);
    if (html.match(enquiryBlock)?.length !== 1) throw Error('Expected one enquiry slot in ' + file);
    const enquiry = enquiryTemplate.replace('{{INLINE}}', path === '/' ? ' open' : '');
    const footer = footerTemplate.replace('{{YEAR}}', String(year))
      .replace('{{TOP}}', () => escape(path) + '#top')
      .replace('{{GROUPS}}', () => footerNavigation(pages, path));
    const header = template.replace('{{NAVIGATION}}', () => navigation(pages, path));
    const updated = html.replace(block, () => header)
      .replace(footerBlock, () => footer)
      .replace(enquiryBlock, () => enquiry)
      .replace(/^[ \t]*<link\b[^>]*href=["'][^"']*\/global-navigation\.css(?:\?[^"']*)?["'][^>]*>\n/gm, '')
      .replace('\n\n  <!-- Structured Data -->', '\n  ' + stylesheet + '\n\n  <!-- Structured Data -->');
    if (updated.split('global-navigation.css').length !== 2 ||
        updated.split('aria-label="Main navigation"').length !== 2 || updated.includes('class="site-header"')) {
      throw Error('Check header and generated head in ' + file);
    }
    if (updated.split('aria-label="Footer"').length !== 2 || /class="(?:site-footer|wrap footer-row)/.test(updated)) {
      throw Error('Check footer in ' + file);
    }
    if (updated.split('id="growth-enquiry"').length !== 2) throw Error('Expected one enquiry form in ' + file);
    if (updated !== html) changes.set(file, updated);
  }
  if (check && changes.size) {
    throw Error('Stale components. Run node scripts/components.mjs for ' +
      [...changes.keys()].map(file => relative(directory, file)).join(', '));
  }
  for (const [file, html] of changes) writeFileSync(file, html);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  generate({ check: process.argv.includes('--check') });
}
