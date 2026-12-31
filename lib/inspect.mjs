// Works out which files an install script really runs, and gives that code a
// fingerprint. A review is tied to the fingerprint: when a release changes the
// code, the old review no longer counts as current.
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { installHooks } from './registry.mjs';

const RESOLVE = ['', '.js', '.cjs', '.mjs', '/index.js'];
const LOCAL_IMPORT = /(?:require\(|from\s+|import\(|import\s+)\s*['"](\.[^'"]+)['"]/g;

export function scriptSources(manifest, files) {
  const sources = new Map();
  const visit = (ref, from, depth) => {
    const base = posix.normalize(posix.join(from, ref));
    for (const suffix of RESOLVE) {
      const path = base + suffix;
      const file = files.get(path);
      if (!file?.content || sources.has(path)) continue;
      if (!/\.[cm]?js$/.test(path) && /\.\w+$/.test(path)) continue;
      const code = file.content.toString('utf8');
      sources.set(path, code);
      if (depth < 3) for (const [, next] of code.matchAll(LOCAL_IMPORT)) visit(next, posix.dirname(path), depth + 1);
      return;
    }
  };
  for (const command of Object.values(installHooks(manifest))) {
    for (const [word] of command.matchAll(/[\w@./-]+/g)) visit(word, '.', 0);
  }
  return sources;
}

export function fingerprint(manifest, sources) {
  // Many scripts have their own version number baked in. That alone is not a change.
  // Nor is the date of a build whose version number is a date, such as 1.20261229.1.
  const [, y, m, d] = /\b(20\d\d)(\d\d)(\d\d)\b/.exec(manifest.version) ?? [];
  const neutral = (text) => {
    const plain = text.replaceAll(manifest.version, 'VERSION');
    return y ? plain.replaceAll(`${y}-${m}-${d}`, 'DATE') : plain;
  };
  const hash = createHash('sha256');
  for (const [hook, command] of Object.entries(installHooks(manifest))) hash.update(`${hook}\0${neutral(command)}\0`);
  for (const path of [...sources.keys()].sort()) hash.update(`${path}\0${neutral(sources.get(path))}\0`);
  return hash.digest('hex').slice(0, 16);
}

const SIGNALS = {
  network: /\bhttps?\.(get|request)\(|\bfetch\(|require\(['"](https?|axios|node-fetch|got|undici|request)['"]\)|from\s+['"](node:)?(https?|axios|node-fetch|got|undici)['"]/,
  spawns: /child_process/,
  writes: /\b(writeFile|copyFile|createWriteStream|symlink|rename|cpSync|chmod)(Sync)?\b/,
  environment: /process\.env\b/,
};

// Plain facts found in the code. These are hints for a reader, never a verdict.
export function signals(manifest, sources) {
  const code = [...Object.values(installHooks(manifest)), ...sources.values()].join('\n');
  const found = Object.entries(SIGNALS).filter(([, re]) => re.test(code)).map(([name]) => name);
  if (/node-gyp|prebuild-install|node-pre-gyp|cmake/.test(Object.values(installHooks(manifest)).join(' '))) found.unshift('native build');
  return found;
}
