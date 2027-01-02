import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const policy = read('public/privacy-policy/index.html');
const anchor = 'cookies-and-tracking-preferences';

test('the banner links directly to the existing cookie section and inventory', () => {
  assert.ok(read('scripts/consent.html').includes('href="/privacy-policy#' + anchor + '"'));
  assert.equal(policy.split('id="' + anchor + '"').length, 2);
  const section = policy.split('id="' + anchor + '"')[1].split('</section>')[0];
  for (const key of ['site-consent', '_clck', '_clsk', '_cltk']) {
    assert.ok(section.includes('<code>' + key + '</code>'));
  }
  assert.match(section, /Both acceptance and rejection remain valid for 180 days/);
  assert.doesNotMatch(policy, /Google Analytics|Google Tag Manager|GA4|GitHub Pages|Cookie Preferences link/i);
});

test('the displayed policy date follows the page registry', () => {
  const { dateModified } = JSON.parse(read('scripts/pages.json'))['/privacy-policy'];
  assert.ok(dateModified && policy.includes('<time datetime="' + dateModified + '">'));
});
