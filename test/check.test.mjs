import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, compareVersions, config } from '../lib/check.mjs';

const index = {
  packages: [
    { name: 'esbuild', verdict: 'skip', does: '', without: '' },
    { name: 'sqlite3', verdict: 'allow', does: '', without: '' },
    { name: '@s/dep', verdict: 'depends', does: '', without: '' },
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
  assert.deepEqual(JSON.parse(config(results, 'yarn').text), { dependenciesMeta: { sqlite3: { built: true }, esbuild: { built: false } } });
});

test('compares versions as numbers', () => {
  assert.ok(compareVersions('0.9.0', '0.10.0') < 0);
  assert.equal(compareVersions('1.2.3-beta.1', '1.2.3'), 0);
});
