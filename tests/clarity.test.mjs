import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = ['clarity', 'consent'].map(name =>
  readFileSync(new URL('../scripts/' + name + '.html', import.meta.url), 'utf8')
    .match(/<script>([\s\S]*?)<\/script>/)[1]).join('\n');
const production = 'https://fridargichuki.com';
const lifetime = 180 * 86400000;

function setup({ origin = production, saved, cookies = '', blocked = false } = {}) {
  const calls = [];
  const elements = {};
  const form = { elements: { analytics: {} } };
  const events = {};
  const session = new Map([['_cltk', 'id'], ['other', 'preserve']]);
  let now = Date.now(), timer;
  const localStorage = {
    getItem: () => saved ?? null,
    setItem(key, value) {
      assert.equal(key, 'site-consent');
      if (blocked) throw Error('blocked');
      saved = value;
    },
    removeItem() { saved = null; },
  };
  const document = {
    getElementById: id => elements[id] ||= { querySelector: () => form, close() {} },
    createElement: type => ({ type, remove() { calls.push('remove'); } }),
    head: { append: el => calls.push(el) },
    get cookie() { return cookies; },
    set cookie(value) { calls.push(value); },
    addEventListener(name, fn) { events[name] = fn; },
  };
  const window = {
    document, localStorage, sessionStorage: { removeItem: key => session.delete(key) },
    location: { origin, hostname: new URL(origin).hostname, pathname: '/resources/report', reload: () => calls.push('reload') },
    addEventListener: document.addEventListener,
    Date: { now: () => now },
    setTimeout(fn, delay) { timer = { fn, delay }; },
    clearTimeout() { timer = null; },
  };
  window.window = window;
  runInNewContext(source, window);
  events.DOMContentLoaded();
  return {
    window, calls, events, session, localStorage, form,
    click: id => elements[id].onclick(),
    banner: elements['cookie-banner'],
    record: () => JSON.parse(saved ?? null),
    advance(ms) {
      assert.ok(timer.delay > 0 && timer.delay <= 2147483647);
      now += ms;
      timer.fn();
    },
  };
}

test('only explicit analytics on the canonical origin loads Clarity, with ads denied', () => {
  for (const origin of [production, 'https://staging.fridargichuki.com',
    'http://localhost:8787', 'https://preview.workers.dev', 'https://www.fridargichuki.com']) {
    const { window, calls, click, record } = setup({ origin });
    assert.equal(window.updateTracking, undefined);
    assert.equal(window.startClarity, undefined);
    assert.equal(window.gtag, undefined);
    assert.deepEqual([...window.dataLayer[0]].slice(0, 2), ['consent', 'default']);
    assert.deepEqual(Object.values(window.dataLayer[0][2]), Array(4).fill('denied'));
    click('reject-all');
    assert.equal(calls.length, 0);
    click('accept-all');
    assert.deepEqual({ ...window.dataLayer.at(-1)[2] }, {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied',
    });
    assert.equal(record().marketing, false);
    if (origin === production) {
      assert.equal(calls[0].src, 'https://www.clarity.ms/tag/102l90nxi7a');
      assert.deepEqual({ ...window.clarity.q[0][1] }, { analytics_Storage: 'granted', ad_Storage: 'denied' });
    } else assert.equal(calls.length, 0);
  }
});

test('acceptance and rejection persist without renewal and expire at exactly 180 days', () => {
  for (const choice of ['accept-all', 'reject-all']) {
    const site = setup();
    site.click(choice);
    const saved = JSON.stringify(site.record());
    const next = setup({ saved });
    assert.equal(next.banner.hidden, true);
    assert.equal(JSON.stringify(next.record()), saved);
    site.advance(lifetime - 1);
    assert.equal(site.banner.hidden, true);
    site.advance(1);
    assert.equal(site.banner.hidden, false);
    assert.equal(site.record(), null);
    assert.equal(site.window.dataLayer.at(-1)[2].analytics_storage, 'denied');
    assert.equal(site.calls.includes('reload'), choice === 'accept-all');
  }
});

test('stale, malformed and unavailable preferences fail closed before loading a tag', () => {
  const site = setup();
  site.click('accept-all');
  for (const change of [{ timestamp: Date.now() - lifetime }, { timestamp: Date.now() + 60000 },
    { analytics: 'yes' }, { marketing: true }, { policyVersion: 1 }]) {
    const next = setup({ saved: JSON.stringify({ ...site.record(), ...change }) });
    assert.equal(next.record(), null);
    assert.equal(next.calls.length, 0);
    assert.equal(next.banner.hidden, false);
  }
  const blocked = setup({ blocked: true, saved: '{' });
  blocked.click('accept-all');
  assert.equal(blocked.calls.length, 0);
  assert.equal(blocked.banner.hidden, false);
});

test('withdrawal restricts beacon destinations before denial and stop, cleans up and reloads', () => {
  const site = setup({ cookies: '_clck=x; _clsk=x; _ga_AB=x; _uetmsclkid=x; essential=y' });
  site.click('accept-all');
  site.calls.length = 0;
  site.session.set('_cltk', 'active');
  site.window.clarity = (name, state) => site.calls.push([name, state?.analytics_Storage, state?.ad_Storage]);
  site.form.onsubmit({ preventDefault() {}, submitter: { value: 'reject' } });
  const [policy, remove, denial, stop] = site.calls;
  assert.equal(policy.httpEquiv, 'Content-Security-Policy');
  assert.match(policy.content, /connect-src 'self'/);
  assert.doesNotMatch(policy.content, /clarity\.ms|\*/);
  assert.equal(remove, 'remove');
  assert.deepEqual(denial, ['consentv2', 'denied', 'denied']);
  assert.equal(stop[0], 'stop');
  for (const name of ['_clck', '_clsk', '_ga_AB', '_uetmsclkid']) {
    for (const path of ['/', '/resources', '/resources/', '/resources/report']) {
      const expired = name + '=; Max-Age=0; Path=' + path;
      assert.ok(site.calls.includes(expired));
      assert.ok(site.calls.includes(expired + '; Domain=fridargichuki.com'));
    }
  }
  assert.ok(!site.calls.some(x => String(x).startsWith('essential=')));
  assert.deepEqual([...site.session.keys()], ['other']);
  assert.equal(site.calls.at(-1), 'reload');
});

test('cross-tab withdrawal discards pending grants even while the SDK is loading', () => {
  const site = setup();
  site.click('accept-all');
  site.localStorage.removeItem('site-consent');
  site.events.storage({ key: 'site-consent' });
  const queue = site.window.clarity.q;
  assert.deepEqual(Array.from(queue, args => args[0]), ['consentv2', 'stop']);
  assert.equal(queue[0][1].analytics_Storage, 'denied');
  assert.equal(site.calls.at(-1), 'reload');
});

test('restoring a tab rechecks storage and stops even if the vendor rejects a command', () => {
  const site = setup();
  site.click('accept-all');
  const commands = [];
  site.window.clarity = name => {
    commands.push(name);
    if (name === 'consentv2') throw Error('vendor failure');
  };
  site.localStorage.removeItem('site-consent');
  site.events.pageshow({ persisted: true });
  assert.deepEqual(commands, ['consentv2', 'stop']);
  assert.equal(site.calls.at(-1), 'reload');
  assert.equal(site.banner.hidden, false);
});
