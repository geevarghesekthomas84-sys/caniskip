import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseLockfile } from '../lib/lockfile.mjs';

// The fixtures were written by npm 10, pnpm 12, Yarn 1 and Bun 1.5 from one package.json.
const fixture = (name) => parseLockfile(readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8'));
const ids = (lock) => new Set(lock.packages.map((p) => `${p.name}@${p.version}`));

for (const [file, kind] of [['package-lock.json', 'npm'], ['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lock', 'bun']]) {
  test(`${file}: finds the packages`, () => {
    const lock = fixture(file);
    assert.equal(lock.kind, kind);
    for (const id of ['esbuild@0.28.2', '@swc/core@1.16.32', 'sqlite3@6.0.1', 'sharp@0.33.5']) assert.ok(ids(lock).has(id), id);
  });
}

test('all four tools agree on the package list', () => {
  const [a, ...rest] = ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lock'].map((f) => [...ids(fixture(f))].sort());
  for (const b of rest) assert.deepEqual(b, a);
});

test('npm: reads the install script flag', () => {
  const flagged = fixture('package-lock.json').packages.filter((p) => p.hasScript).map((p) => p.name).sort();
  assert.deepEqual(flagged, ['@swc/core', 'core-js', 'esbuild', 'puppeteer', 'sharp', 'sqlite3']);
});

test('npm: old lockfiles, nested packages, aliases and links', () => {
  const v1 = parseLockfile(JSON.stringify({ lockfileVersion: 1, dependencies: { a: { version: '1.0.0', dependencies: { b: { version: '2.0.0' } } }, c: { version: 'npm:@x/real@3.0.0' } } }));
  assert.deepEqual([...ids(v1)], ['a@1.0.0', 'b@2.0.0', '@x/real@3.0.0']);
  const v3 = parseLockfile(JSON.stringify({ lockfileVersion: 3, packages: { '': {}, 'node_modules/a/node_modules/@s/b': { version: '1.2.3' }, 'node_modules/w': { link: true }, 'node_modules/alias': { name: 'real', version: '4.0.0' } } }));
  assert.deepEqual([...ids(v3)], ['@s/b@1.2.3', 'real@4.0.0']);
});

test('pnpm: older key styles', () => {
  const lock = parseLockfile("lockfileVersion: '6.0'\n\npackages:\n\n  /esbuild@0.17.0:\n    x: 1\n\n  /@swc/core@1.3.0(@swc/helpers@0.5.0):\n    x: 1\n");
  assert.deepEqual([...ids(lock)], ['esbuild@0.17.0', '@swc/core@1.3.0']);
});

test('yarn berry: normal, aliased and workspace entries', () => {
  const lock = parseLockfile('__metadata:\n  version: 8\n\n"@swc/core@npm:^1.3.0, @swc/core@npm:^1.4.0":\n  version: 1.7.0\n\n"my-esbuild@npm:esbuild@^0.20.0":\n  version: 0.20.2\n\n"app@workspace:.":\n  version: 0.0.0-use.local\n');
  assert.deepEqual([...ids(lock)], ['@swc/core@1.7.0', 'esbuild@0.20.2']);
});

test('anything else is refused with a clear message', () => {
  for (const text of ['', 'hello', '{"name":"x"}', '[]']) assert.throws(() => parseLockfile(text), /does not look like/);
});
