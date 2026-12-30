import { hybridStyles } from './styles.mjs';
import { generate } from './components.mjs';
import { appendFileSync, cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, '../public');

export function build(output, excluded = new Set(), transform = html => html) {
  const pages = [];
  const sheets = new Set();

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
    writeFileSync(page, hybridStyles(transform(html, page), output, sheets));
  }
  return sheets;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const output = join(here, '../.wrangler/production-public');
  const sheets = build(output);
  // Only generated, content-addressed files can safely be cached for a year.
  for (const url of [...sheets].sort()) {
    appendFileSync(join(output, '_headers'),
      `\n${url}\n  Cache-Control: public, max-age=31536000, immutable\n`);
  }
}
