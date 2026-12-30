import { generate } from '../scripts/components.mjs';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, '../public');
const output = join(here, '.wrangler/staging-public');
const excluded = new Set(['sitemap', 'sitemap.xml', 'robots.txt', join('assets', 'css', 'sitemap.css')]);
const pages = [];

generate({ check: true });

// Rebuild from scratch so removed pages cannot survive a previous build.
rmSync(output, { recursive: true, force: true });
cpSync(source, output, {
  recursive: true,
  filter(file, destination) {
    if (excluded.has(relative(source, file))) return false;
    if (file.endsWith('.html')) pages.push(destination);
    return true;
  },
});

for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  const staging = html.replace(/^[ \t]*<li><a href="\/sitemap\/?"[^>]*>[^<]+<\/a><\/li>\n/gm, '');

  if (/\/sitemap(?:\/|\.xml|\.css|(?=["'?#\s<>]|$))/i.test(staging)) {
    throw new Error(`Unexpected sitemap reference in ${page}`);
  }

  if (staging !== html) writeFileSync(page, staging);
}
