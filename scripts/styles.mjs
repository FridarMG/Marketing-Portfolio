import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';

// Opt in only components that start below the opening content. Unknown rules,
// responsive overrides, keyboard states and shared typography stay critical.
const later = {
  'global-navigation': /^(?:\.global-footer|\.enquiry-|\.contact-|html:has\(\.enquiry-|#spam-check|#enquiry-status)/,
  homepage: /^\.(?:global-footer|work-|scope-|service|approach-|insight|contact|cta|journey-|method|buyer-|pricing-|engagement-|consultation-)/,
  'portfolio-design': /\.(?:bb-(?!gap|toc)|formation-(?:achievement|confidentiality|content|domain|evidence|figure|image|results|traffic|zoom)|impact-|innovation-|portfolio-value-difference|value-|competitive-|comparison-|competitor|result-topic|strategic-insight)/,
  'closing-cta': /^\./,
  resources: /^\.(?:commercial|cta-benefits|audit-example \.global-footer)/,
};

function compact(root) {
  root.walkComments(comment => comment.remove());
  root.walk(node => {
    node.raws.before = '';
    node.raws.between = node.type === 'decl' ? ':' : '';
    if (node.nodes) node.raws.after = '';
  });
  return root.toString().trim();
}

function split(container, pattern) {
  const deferred = container.clone({ nodes: [] });
  for (const node of [...container.nodes]) {
    const print = node.type === 'atrule' && node.name === 'media' && node.params === 'print';
    const below = node.type === 'rule' && node.selectors.every(s => pattern?.test(s));
    if (print || below) {
      deferred.append(node.remove());
    } else if (node.nodes) {
      const children = split(node, pattern);
      if (children.nodes.length) deferred.append(children);
      if (!node.nodes.length) node.remove();
    }
  }
  return deferred;
}

// Preserve classes added by the carousel, report contents and case study scripts.
const dynamic = ['active', 'toc-toggle', 'enhanced', 'static-number', 'count-overlay',
  'count-running', 'table-scroll-hint', 'is-overflowing'];

function removeUnused(root, name, classes) {
  if (!['home', 'homepage', 'portfolio-design', 'resources'].includes(name)) return;
  // Only remove rules where every selector starts with a missing required class.
  // Leave complex conditions such as :has(), :is() and :not() alone.
  root.walkRules(rule => {
    if (rule.selectors.every(selector => {
      const required = selector.match(/^\.([\w-]+)(?=[\s.#:>+~\[]|$)/)?.[1];
      return required && !classes.has(required);
    })) rule.remove();
  });
}

export function hybridStyles(html, output, sheets) {
  const classes = new Set(dynamic);
  for (const [, value] of html.matchAll(/\bclass=["']([^"']+)["']/g)) {
    for (const token of value.split(/\s+/)) classes.add(token);
  }
  return html.replace(/<link rel="stylesheet" href="\/assets\/css\/([\w-]+)\.css(?:\?[^"]*)?">/g, (link, name) => {
    const dir = join(output, 'assets/css');
    const source = readFileSync(join(dir, name + '.css'), 'utf8');
    if (/@import|<\/style|url\(\s*["']?(?!["']|data:|\/|https?:)/i.test(source)) return link;
    const root = postcss.parse(source);
    removeUnused(root, name, classes);
    // Short index pages can show their footer on the first screen.
    const pattern = name === 'global-navigation' && (classes.has('listing-case-study') || classes.has('sitemap'))
      ? /^(?:\.enquiry-|\.contact-|html:has\(\.enquiry-|#spam-check|#enquiry-status)/
      : later[name];
    const deferred = compact(split(root, pattern));
    const critical = compact(root);
    const style = critical ? `<style>${critical}</style>` : '';
    if (!deferred) return style;
    const hash = createHash('sha256').update(deferred).digest('hex').slice(0, 12);
    const file = `${name}-${hash}.css`;
    writeFileSync(join(dir, file), deferred);
    const url = `/assets/css/${file}`;
    sheets.add(url);
    const sheet = `<link rel="stylesheet" href="${url}"`;
    return `${style}\n  ${sheet} media="print" onload="this.onload=null;this.media='all'">\n  <noscript>${sheet}></noscript>`;
  });
}
