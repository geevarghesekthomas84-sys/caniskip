// Guards the data itself, so a bad edit to reviews.json cannot be published.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fingerprint, scriptSources } from '../lib/inspect.mjs';
import { mergeReviews } from '../lib/merge.mjs';

const load = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const reviews = load('reviews.json');
const { packages } = load('packages.json');
const probes = load('probes.json');

test('every review is complete', () => {
  for (const [name, r] of Object.entries(reviews)) {
    assert.ok(['skip', 'depends', 'allow', 'unsettled'].includes(r.verdict), `${name}: ${r.verdict}`);
    for (const key of ['kind', 'does', 'without', 'version', 'fingerprint']) assert.ok(r[key], `${name} has no "${key}"`);
    for (const key of ['does', 'without']) assert.match(r[key], /\.$/, `${name}: "${key}" should be a full sentence`);
  }
});

test('a failing test overrules the written verdict', () => {
  const facts = [{ name: 'a', fingerprint: 'x' }, { name: 'b', fingerprint: 'new' }, { name: 'c', fingerprint: 'x' }];
  const review = (verdict) => ({ verdict, kind: 'message', does: 'D.', without: 'W.', fingerprint: 'x' });
  const [a, b, c] = mergeReviews(facts, { a: review('skip'), b: review('allow') }, { a: { result: 'fails' }, b: { result: 'fails' } });
  // The version we read is carried along, never the version of the release.
  const [read] = mergeReviews([{ name: 'a', version: '2.0.0', reviewed: '2.0.0', fingerprint: 'x' }], { a: { ...review('allow'), version: '1.0.0' } }, {});
  assert.equal(read.reviewed, '1.0.0');
  assert.deepEqual([a.verdict, a.disputed], ['unsettled', 'skip']);
  assert.deepEqual([b.verdict, b.review], ['allow', 'changed']);
  assert.deepEqual([c.verdict, c.review], ['unsettled', 'none']);
});

test('every test file belongs to a package in the index', () => {
  const names = new Set(packages.map((p) => p.name));
  for (const f of readdirSync(new URL('../probes', import.meta.url))) assert.ok(names.has(f.replace(/\.mjs$/, '').replace('+', '/')), f);
});

test('the fingerprint follows the code, not the version number', () => {
  const files = (code) => new Map([['install.js', { content: Buffer.from(code) }], ['lib.js', { content: Buffer.from('module.exports = 1') }]]);
  const m = (version) => ({ version, scripts: { postinstall: 'node install.js' } });
  const print = (version, code) => fingerprint(m(version), scriptSources(m(version), files(code)));
  const code = (v) => `require('./lib'); const version = '${v}';`;
  assert.equal(print('1.0.0', code('1.0.0')), print('1.0.1', code('1.0.1')));
  assert.notEqual(print('1.0.0', code('1.0.0')), print('1.0.0', code('1.0.0') + 'fetch("https://evil.example")'));
  const dated = (day) => `const version = '1.202612${day}.1', built = '2026-12-${day}';`;
  assert.equal(print('1.20261227.1', dated(27)), print('1.20261229.1', dated(29)));
  assert.notEqual(print('1.20261227.1', dated(27)), print('1.20261227.1', dated(27).replace('2026-12-27', '2026-12-01')));
  assert.deepEqual([...scriptSources(m('1.0.0'), files(code('1.0.0'))).keys()], ['install.js', 'lib.js']);
});

test('nothing private slipped into the test results', () => {
  assert.doesNotMatch(JSON.stringify(probes), /\/home\/|\/root\/|\/tmp\/caniskip/);
});
