import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, compareVersions, config } from '../lib/check.mjs';

const index = {
  packages: [
    { name: 'esbuild', version: '0.28.2', reviewed: '0.28.2', verdict: 'skip', does: '', without: '' },
    { name: 'sqlite3', version: '6.0.2', reviewed: '6.0.1', verdict: 'allow', does: '', without: '' },
    { name: '@s/dep', version: '1.0.0', reviewed: '1.0.0', verdict: 'depends', does: '', without: '' },
  ],
};
const retired = [{ name: 'sharp', last: '0.34.5', first_without: '0.35.0' }];
const run = (packages) => check(packages, index, retired).map((r) => `${r.name}:${r.verdict}`);

test('gives each package its verdict, decisions first', () => {
  assert.deepEqual(run([{ name: 'esbuild', version: '1.0.0' }, { name: 'sqlite3', version: '6.0.1' }, { name: '@s/dep', version: '1.0.0' }, { name: 'plain', version: '1.0.0' }]), ['sqlite3:allow', '@s/dep:depends', 'esbuild:skip']);
});

test('a package that dropped its script only matters on old versions', () => {
  assert.deepEqual(run([{ name: 'sharp', version: '0.33.5' }]), ['sharp:upgrade']);
  assert.deepEqual(run([{ name: 'sharp', version: '0.35.0' }]), []);
});

test('trusts the lockfile when it says there is no script', () => {
  assert.deepEqual(run([{ name: 'esbuild', version: '0.1.0', hasScript: false }]), []);
});

test('never hides a script it does not know', () => {
  assert.deepEqual(run([{ name: 'private-thing', version: '1.0.0', hasScript: true }]), ['private-thing:unknown']);
});

test('config: pins what it allows, denies what you can skip, leaves the rest to you', () => {
  const results = check([{ name: 'esbuild', version: '0.28.2' }, { name: 'sqlite3', version: '6.0.1' }, { name: '@s/dep', version: '1.0.0' }], index, retired);
  assert.deepEqual(JSON.parse(config(results, 'npm').text), { allowScripts: { 'sqlite3@6.0.1': true, esbuild: false } });
  assert.equal(config(results, 'pnpm').text, 'allowBuilds:\n  sqlite3@6.0.1: true\n  esbuild: false\n');
  assert.deepEqual(JSON.parse(config(results, 'bun').text), { trustedDependencies: ['sqlite3'] });
  assert.deepEqual(JSON.parse(config(results, 'yarn').text), { dependenciesMeta: { 'sqlite3@6.0.1': { built: true }, esbuild: { built: false } } });
});

test('compares versions as numbers', () => {
  assert.ok(compareVersions('0.9.0', '0.10.0') < 0);
  assert.equal(compareVersions('1.2.3-beta.1', '1.2.3'), 0);
});

const TOOLS = ['npm', 'pnpm', 'yarn', 'bun'];

test('approves the exact version we read and no other', () => {
  // 5.1.7 is older, 6.0.2 is the current version that nobody has read, 6.0.1-rc.1 only looks like 6.0.1.
  for (const version of ['5.1.7', '6.0.2', '7.0.0', '6.0.1-rc.1', '6.0.1+build']) {
    const results = check([{ name: 'sqlite3', version, hasScript: true }], index, retired);
    assert.equal(results[0].verdict, 'unreviewed', version);
    for (const tool of TOOLS) assert.doesNotMatch(config(results, tool).text, /sqlite3/, `${tool} ${version}`);
  }
});

test('approves nothing when the index does not say which version was read', () => {
  const old = { packages: [{ name: 'sqlite3', version: '6.0.1', verdict: 'allow', does: '', without: '' }] };
  assert.equal(check([{ name: 'sqlite3', version: '6.0.1' }], old, [])[0].verdict, 'unreviewed');
});

test('two versions in one lockfile: only the one we read is approved', () => {
  const results = check([{ name: 'sqlite3', version: '6.0.1' }, { name: 'sqlite3', version: '5.1.7' }], index, retired);
  assert.deepEqual(JSON.parse(config(results, 'npm').text), { allowScripts: { 'sqlite3@6.0.1': true } });
  assert.equal(config(results, 'pnpm').text, 'allowBuilds:\n  sqlite3@6.0.1: true\n');
  assert.deepEqual(JSON.parse(config(results, 'yarn').text), { dependenciesMeta: { 'sqlite3@6.0.1': { built: true } } });
  // Bun has no way to say which version, so it gets no approval at all.
  assert.deepEqual(JSON.parse(config(results, 'bun').text), { trustedDependencies: [] });
});
