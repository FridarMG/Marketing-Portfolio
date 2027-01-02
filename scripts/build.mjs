import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
  execFileSync('python3', [join(here, 'heads.py'), '--check'], { stdio: 'inherit' });
  execFileSync('python3', [join(here, 'icons.py')], { stdio: 'inherit' });
  const sprite = readFileSync(join(source, 'assets/icons.svg'));
  const hash = createHash('sha256').update(sprite).digest('hex').slice(0, 12);
  const icons = `/assets/icons-${hash}.svg`;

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

  // Keep the unversioned URL available for older HTML.
  writeFileSync(join(output, icons), sprite);
  const clarity = readFileSync(join(here, 'clarity.html'), 'utf8');
  const consent = readFileSync(join(here, 'consent.html'), 'utf8');
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    writeFileSync(page, hybridStyles(transform(html, page), output, sheets)
      .replace('</head>', () => clarity + '</head>')
      .replace(/<body\b[^>]*>/, body => body + '\n' + consent)
      .replaceAll('/assets/icons.svg#', icons + '#'));
  }
  return new Set([...sheets, icons]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const output = join(here, '../.wrangler/production-public');
  const assets = build(output);
  // Only generated, content-addressed files can safely be cached for a year.
  for (const url of [...assets].sort()) {
    appendFileSync(join(output, '_headers'),
      `\n${url}\n  Cache-Control: public, max-age=31536000, immutable\n`);
  }
}
