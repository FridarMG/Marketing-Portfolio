import { test } from 'node:test';
import assert from 'node:assert/strict';
import site from '../worker.mjs';
import staging from '../staging/worker.mjs';

const hostname = 'staging.fridargichuki.com';
const origin = 'https://' + hostname;
const url = origin + '/api/enquiry';
const input = {
  name: 'Example', email: 'test@example.org', website: 'example.org',
  service: 'Help me decide', challenge: 'More leads', token: 'token',
};

test('enquiries require a verified challenge and a successful email before booking', async t => {
  const result = { success: true, hostname, action: 'enquiry' };
  const verify = t.mock.method(globalThis, 'fetch', async () => Response.json(result));
  const send = t.mock.fn(async () => ({ messageId: 'accepted' }));
  const env = { EMAIL: { send }, TURNSTILE_SITE_KEY: 'public', TURNSTILE_SECRET: 'private', ENQUIRY_TO: 'owner@example.org' };
  const post = (changes = {}, source = origin) => {
    const body = JSON.stringify({ ...input, ...changes });
    return staging.fetch(new Request(url, { method: 'POST', body, headers: {
      Origin: source, 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(body)),
    }}), env);
  };
  assert.equal((await site.fetch(new Request(url), {})).status, 503);
  assert.deepEqual(await (await site.fetch(new Request(url), env)).json(), {sitekey: 'public'});
  assert.equal((await post({}, 'https://other.example')).status, 403);
  for (const invalid of [{ name: ' ' }, { email: 'a@example.org\nbcc:x' }, { website: 'bad' },
    { challenge: 'x'.repeat(3001) }, { token: '' }, { service: 'unknown' }]) {
    assert.equal((await post(invalid)).status, 400);
  }
  assert.equal(verify.mock.callCount(), 0);
  for (const invalid of [{ success: false }, { hostname: 'example.org' }, { action: 'other' }]) {
    verify.mock.mockImplementationOnce(async () => Response.json({...result, ...invalid}));
    assert.equal((await post()).status, 403);
  }
  assert.equal(send.mock.callCount(), 0);
  send.mock.mockImplementationOnce(async () => { throw Error('failed'); });
  assert.equal((await post()).status, 503);
  const response = await post({to:'untrusted@example.org'});
  assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.deepEqual(await response.json(), {sent:true});
  const message = send.mock.calls.at(-1).arguments[0];
  assert.equal(message.to, env.ENQUIRY_TO);
  assert.equal(message.from, "hello@fridargichuki.com");
  assert.equal(message.replyTo, input.email);
  for (const key of ['name','email','service','website','challenge']) assert.ok(message.text.includes(input[key]));
});
