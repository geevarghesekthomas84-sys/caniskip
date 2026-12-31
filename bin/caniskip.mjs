#!/usr/bin/env node
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs, styleText } from 'node:util';
import { check, config } from '../lib/check.mjs';
import { parseLockfile } from '../lib/lockfile.mjs';

const HELP = `caniskip: which npm install scripts can you skip?

  caniskip                  check the lockfile in this folder
  caniskip path/to/project  check another project, or a lockfile directly
  caniskip esbuild sharp    look up packages by name

  --config   print only the config to paste (npm, pnpm, Bun or Yarn, from your lockfile)
  --json     print the result as JSON
  --latest   use today's index from the website instead of the one in this version
  --help     show this text

Exit code 1 means a script needs your decision.`;

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: { config: { type: 'boolean' }, json: { type: 'boolean' }, latest: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
  });
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
const { values: flags, positionals } = args;
if (flags.help) {
  console.log(HELP);
  process.exit(0);
}

const fail = (message) => {
  console.error(message);
  process.exit(2);
};

async function data(name) {
  if (flags.latest) {
    const { homepage } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    const res = await fetch(`${homepage}data/${name}`).catch((error) => fail(`Could not fetch the latest index: ${error.message}`));
    if (!res.ok) fail(`Could not fetch the latest index: ${res.status}`);
    return res.json();
  }
  return JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
}

const LOCKFILES = ['pnpm-lock.yaml', 'bun.lock', 'yarn.lock', 'npm-shrinkwrap.json', 'package-lock.json'];
const LABEL = {
  allow: ['blue', 'ALLOW IT', 'It breaks without its script.'],
  unreviewed: ['magenta', 'NOT REVIEWED', 'We read another version, so we do not approve this one.'],
  depends: ['yellow', 'DEPENDS', 'Read the line and decide.'],
  upgrade: ['cyan', 'UPGRADE', 'A newer version has no script.'],
  unsettled: ['magenta', 'NOT SETTLED', 'We have not tested this one.'],
  unknown: ['magenta', 'NOT IN INDEX', 'Read the script yourself.'],
  skip: ['green', 'SKIP IT', 'It works without its script.'],
};
const paint = (color, text) => (process.stdout.isTTY && !process.env.NO_COLOR ? styleText(color, text) : text);

const [index, retired] = await Promise.all([data('packages.json'), data('retired.json')]);
const target = positionals[0] ?? '.';
const isPath = positionals.length <= 1 && existsSync(target);

if (!isPath) {
  const results = positionals.map((name) => {
    const entry = index.packages.find((p) => p.name === name);
    if (entry) return { name, version: entry.reviewed ?? entry.version, verdict: entry.verdict, does: entry.does, without: entry.without, ...(entry.reviewed !== entry.version ? { current: entry.version } : {}) };
    const gone = retired.find((r) => r.name === name);
    if (gone) return { name, verdict: 'skip', does: `Has had no install script since ${gone.first_without}.`, without: 'Nothing to approve on a current version.' };
    return { name, verdict: 'none', does: 'Not in the index: no install script in its current version, or not in the 20,000 most downloaded packages.', without: '' };
  });
  if (flags.json) console.log(JSON.stringify(results, null, 2));
  else {
    for (const r of results) {
      const [color, label] = LABEL[r.verdict] ?? ['gray', 'NO ENTRY'];
      console.log(`\n${paint(color, label.padEnd(12))} ${r.name}${r.version ? ` ${r.version}` : ''}\n             ${r.does}${r.without ? `\n             Without it: ${r.without}` : ''}${r.current ? `\n             The current version is ${r.current}. We have not read that one.` : ''}`);
    }
    console.log();
  }
  process.exit(0);
}

const path = statSync(target).isDirectory() ? LOCKFILES.map((f) => join(target, f)).find(existsSync) : target;
if (!path) fail(`No lockfile in ${target}. Looked for ${LOCKFILES.join(', ')}.`);
let lock;
try {
  lock = parseLockfile(readFileSync(path, 'utf8'));
} catch (error) {
  fail(`${path}: ${error.message}`);
}
const results = check(lock.packages, index, retired);
const snippet = config(results, lock.kind);
const undecided = results.filter((r) => ['unreviewed', 'depends', 'unsettled', 'unknown', 'upgrade'].includes(r.verdict));

if (flags.config) {
  process.stdout.write(snippet.text);
} else if (flags.json) {
  console.log(JSON.stringify({ lockfile: path, checked: lock.packages.length, results: results.map(({ entry, ...r }) => r), config: snippet }, null, 2));
} else {
  console.log(`\n${path}: ${lock.packages.length} packages, ${results.length} with an install script.`);
  let last = '';
  for (const r of results) {
    const [color, label, meaning] = LABEL[r.verdict];
    if (label !== last) console.log(`\n${paint(color, label)}  ${meaning}`);
    last = label;
    const rest = r.verdict === 'skip' ? '' : r.verdict === 'unreviewed' ? `\n    ${r.without}` : `\n    Without it: ${r.without}`;
    console.log(`  ${r.name}@${r.version}\n    ${r.does}${rest}`);
  }
  if (results.length) console.log(`\nPut this in ${snippet.file}:\n\n${snippet.text}`);
  if (snippet.note) console.log(`${snippet.note}\n`);
  if (undecided.length) console.log(`${undecided.length} left out of the config, because the choice is yours: ${[...new Set(undecided.map((r) => r.name))].join(', ')}\n`);
}
process.exitCode = undecided.length ? 1 : 0;
