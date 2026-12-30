import { generate } from './components.mjs';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, '../public');

// Keep the font preload from competing with render-blocking CSS on cold loads.
// Only inline simple local stylesheets that work unchanged at the document URL.
function inlineStyles(html) {
  return html.replace(/<link rel="stylesheet" href="(\/assets\/css\/[\w-]+\.css)(?:\?[^"]*)?">/g,
    (link, path) => {
      const css = readFileSync(join(source, path), 'utf8');
      if (/@import|<\/style|url\(\s*["']?(?!["']|data:|\/|https?:)/i.test(css)) return link;
      return `<style>\n${css}\n</style>`;
    });
}

export function build(output, excluded = new Set(), transform = html => html, styles = inlineStyles) {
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
    writeFileSync(page, styles(transform(html, page), output));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build(join(here, '../.wrangler/production-public'));
}
