// The daily job. Asks the npm registry for the current version of every watched
// package, finds the ones with an install script, and records what changed.
// It downloads code to read it. It never runs it.
import { readFile, writeFile } from 'node:fs/promises';
import { fingerprint, scriptSources, signals } from '../lib/inspect.mjs';
import { answers, installHooks, manifest, packument, pool, tarball } from '../lib/registry.mjs';
import { compareVersions } from '../lib/check.mjs';
import { mergeReviews } from '../lib/merge.mjs';
import { readTarball } from '../lib/tar.mjs';

const file = (name) => new URL(`../data/${name}`, import.meta.url);
const load = async (name, fallback) => JSON.parse(await readFile(file(name), 'utf8').catch(() => JSON.stringify(fallback)));
const save = (name, value) => writeFile(file(name), JSON.stringify(value, null, 1) + '\n');

const today = new Date().toISOString().slice(0, 10);
const watched = (await readFile(file('watchlist.tsv'), 'utf8'))
  .split('\n')
  .filter((l) => l && !l.startsWith('#'))
  .map((l, i) => ({ name: l.split('\t')[0], downloads: Number(l.split('\t')[1]), rank: i + 1 }));
const reviews = await load('reviews.json', {});
const probes = await load('probes.json', {});
const before = await load('packages.json', { packages: [] });
const changes = await load('changes.json', []);
const retired = await load('retired.json', []);
const known = new Map(before.packages.map((p) => [p.name, p]));

const started = Date.now();
const progress = (done) => console.log(`${done} of ${watched.length} checked after ${Math.round((Date.now() - started) / 1000)} s ${JSON.stringify(answers)}`);
let done = 0;
const failed = [];
const manifests = new Map();
await pool(watched, 15, async ({ name }) => {
  try {
    const doc = await packument(name);
    const version = doc?.['dist-tags']?.latest;
    const short = doc?.versions?.[version];
    if (!short) manifests.set(name, null);
    // The short form only says that there is a script. The full manifest says which one.
    else if (!short.hasInstallScript) manifests.set(name, { version });
    else manifests.set(name, known.get(name)?.version === version ? { version, unchanged: true } : await manifest(name, version));
  } catch {
    failed.push(name);
  }
  if (++done % 2000 === 0) progress(done);
});
if (failed.length > watched.length * 0.01) {
  console.error(`The registry did not answer for ${failed.length} packages. Nothing was written.`);
  process.exit(1);
}

const note = (change) => {
  changes.unshift({ date: today, ...change });
  console.log(`${change.type.padEnd(8)} ${change.name} ${change.from ?? ''} -> ${change.version}`);
};

const packages = [];
await pool(watched, 10, async ({ name, downloads, rank }) => {
  const old = known.get(name);
  if (failed.includes(name)) {
    if (old) packages.push({ ...old, downloads, rank });
    return;
  }
  const m = manifests.get(name);
  const hooks = m?.unchanged ? old.hooks : m ? installHooks(m) : {};
  if (!Object.keys(hooks).length) {
    if (old) {
      note({ type: 'removed', name, from: old.version, version: m?.version ?? 'unpublished' });
      if (m) retired.push({ name, last: old.version, first_without: m.version });
    }
    return;
  }
  let facts = old;
  if (!old || old.version !== m.version) {
    try {
      const sources = scriptSources(m, readTarball(await tarball(m.dist.tarball)));
      facts = { version: m.version, hooks, files: [...sources.keys()], signals: signals(m, sources), fingerprint: fingerprint(m, sources) };
    } catch (error) {
      console.error(`could not read ${name}: ${error.message}`);
      if (old) packages.push({ ...old, downloads, rank });
      return;
    }
    if (old && old.fingerprint !== facts.fingerprint) note({ type: 'changed', name, from: old.version, version: m.version });
    if (!old && known.size && !process.argv.includes('--new-watchlist')) note({ type: 'added', name, version: m.version, script: Object.values(hooks).join(' ; ').slice(0, 200) });
  }
  packages.push({
    name,
    version: m.version,
    rank,
    downloads,
    ...((m.unchanged ? old.deprecated : m.deprecated) ? { deprecated: true } : {}),
    hooks: facts.hooks,
    files: facts.files,
    signals: facts.signals,
    fingerprint: facts.fingerprint,
  });
});
packages.sort((a, b) => a.rank - b.rank);

// Packages that dropped their script a while ago, so old advice about them is out of date.
if (process.argv.includes('--history')) {
  for (const name of process.argv.slice(process.argv.indexOf('--history') + 1)) {
    const doc = await packument(name);
    const latest = doc['dist-tags'].latest;
    const stable = Object.keys(doc.versions).filter((v) => !v.includes('-') && compareVersions(v, latest) <= 0).sort(compareVersions);
    const at = stable.findLastIndex((v) => doc.versions[v].hasInstallScript);
    if (at === -1 || at === stable.length - 1 || retired.some((r) => r.name === name)) continue;
    retired.push({ name, last: stable[at], first_without: stable[at + 1] });
  }
}
const active = new Set(packages.map((p) => p.name));

await save('packages.json', { updated: new Date().toISOString(), checked: watched.length - failed.length, packages: mergeReviews(packages, reviews, probes) });
await save('changes.json', changes.slice(0, 1000));
await save('retired.json', retired.filter((r) => !active.has(r.name)).sort((a, b) => (a.name < b.name ? -1 : 1)));
console.log(`${packages.length} of ${watched.length - failed.length} packages run a script on install.`);
