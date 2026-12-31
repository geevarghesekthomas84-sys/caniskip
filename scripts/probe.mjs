// Installs a package with install scripts OFF, then actually uses it.
//   node scripts/probe.mjs                 every package that has a probe
//   node scripts/probe.mjs --stale         only packages whose version changed since the last run
//   node scripts/probe.mjs --confirm       every package, and each failure again with scripts on
//   node scripts/probe.mjs esbuild bcrypt  just these
//
// This runs third-party code. In CI it runs in a job with no token and no secrets.
import { spawn } from 'node:child_process';
import { copyFile, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../lib/registry.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const json = async (file, fallback) =>
  JSON.parse(await readFile(join(root, file), 'utf8').catch(() => JSON.stringify(fallback)));

const fileToName = (file) => file.replace(/\.mjs$/, '').replace('+', '/');
const nameToFile = (name) => `${name.replace('/', '+')}.mjs`;

const sh = (cmd, argv, cwd, timeout) =>
  new Promise((resolve) => {
    const child = spawn(cmd, argv, {
      cwd,
      detached: true,
      env: { PATH: process.env.PATH, HOME: cwd, HTTPS_PROXY: process.env.HTTPS_PROXY ?? '', NODE_EXTRA_CA_CERTS: process.env.NODE_EXTRA_CA_CERTS ?? '', npm_config_cache: join(tmpdir(), 'caniskip-npm-cache') },
    });
    let output = '';
    const timer = setTimeout(() => { output += '\nError: timed out'; try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, timeout);
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('error', (error) => { clearTimeout(timer); resolve({ code: -1, output: String(error) }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, output: output.slice(-20_000) }); });
  });

const firstError = (output, dir) => {
  const lines = output.replaceAll(dir, '.').split('\n').map((l) => l.trim());
  const line =
    lines.find((l) => /^(\w*Error|Error)\b.*: /.test(l)) ?? lines.find((l) => /error|cannot|not found|no such/i.test(l)) ?? lines.find(Boolean) ?? '';
  return line.replace(/\s+/g, ' ').slice(0, 220);
};

export async function probe(name, version = 'latest', { scripts = false } = {}) {
  const file = join(root, 'probes', nameToFile(name));
  const source = await readFile(file, 'utf8');
  const extra = /^\/\/ needs: (.+)$/m.exec(source)?.[1].split(/\s+/) ?? [];
  const dir = await mkdtemp(join(tmpdir(), 'caniskip-'));
  try {
    await writeFile(join(dir, 'package.json'), '{"name":"probe","private":true,"type":"module"}');
    const install = await sh(
      'npm',
      ['install', '--no-audit', '--no-fund', `--ignore-scripts=${!scripts}`, `${name}@${version}`, ...extra],
      dir,
      90_000,
    );
    if (install.code !== 0) return { result: 'error', error: `install failed: ${firstError(install.output, dir)}` };
    const installed = JSON.parse(await readFile(join(dir, 'node_modules', name, 'package.json'), 'utf8'));
    await copyFile(file, join(dir, 'probe.mjs'));
    await copyFile(join(root, 'lib/probe-kit.mjs'), join(dir, 'kit.mjs'));
    const run = await sh(process.execPath, ['--import', './kit.mjs', 'probe.mjs'], dir, 50_000);
    return {
      version: installed.version,
      result: run.code === 0 ? 'works' : 'fails',
      ...(run.code === 0 ? {} : { error: firstError(run.output, dir) }),
    };
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const results = await json('data/probes.json', {});
  const index = await json('data/packages.json', { packages: [] });
  const latest = Object.fromEntries(index.packages.map((p) => [p.name, p.version]));
  let names = (await readdir(join(root, 'probes'))).filter((f) => f.endsWith('.mjs')).map(fileToName);
  const wanted = args.filter((a) => !a.startsWith('--'));
  if (wanted.length) names = names.filter((n) => wanted.includes(n));
  if (args.includes('--stale')) names = names.filter((n) => latest[n] && results[n]?.version !== latest[n]);

  const date = new Date().toISOString().slice(0, 10);
  await pool(names, Number(process.env.PROBE_JOBS ?? 4), async (name) => {
    let r = await probe(name, 'latest', { scripts: args.includes('--with-scripts') });
    if (r.result === 'fails' && (args.includes('--confirm') || results[name]?.result !== 'fails')) {
      // A new failure. Before believing it, check that the package works with scripts ON.
      const control = await probe(name, r.version, { scripts: true });
      if (control.result !== 'works') r = { result: 'error', version: r.version, error: 'fails with scripts on as well, so this says nothing about the script' };
    }
    console.log(`${r.result.padEnd(6)} ${name}@${r.version ?? '?'} ${r.error ?? ''}`);
    if (r.result !== 'error' && !args.includes('--with-scripts')) {
      results[name] = { ...r, date, node: process.versions.node, platform: `${process.platform}-${process.arch}` };
    }
  });
  if (!args.includes('--with-scripts')) {
    const sorted = Object.fromEntries(Object.entries(results).sort(([a], [b]) => (a < b ? -1 : 1)));
    await writeFile(join(root, 'data/probes.json'), JSON.stringify(sorted, null, 1) + '\n');
  }
}
