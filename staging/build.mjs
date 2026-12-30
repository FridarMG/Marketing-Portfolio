import { hybridStyles } from './styles.mjs';
import { build } from '../scripts/build.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const output = join(here, '.wrangler/staging-public');
const excluded = new Set(['sitemap', 'sitemap.xml', 'robots.txt', join('assets', 'css', 'sitemap.css')]);
build(output, excluded, (html, page) => {
  const staging = html.replace(/^[ \t]*<li><a href="\/sitemap\/?"[^>]*>[^<]+<\/a><\/li>\n/gm, '');

  if (/\/sitemap(?:\/|\.xml|\.css|(?=["'?#\s<>]|$))/i.test(staging)) {
    throw new Error(`Unexpected sitemap reference in ${page}`);
  }

  return staging;
}, hybridStyles);
