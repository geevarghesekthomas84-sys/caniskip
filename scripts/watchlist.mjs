// Rebuilds data/watchlist.tsv from the "download-counts" npm package (MIT), which
// holds monthly downloads for all of npm. Run it now and then, followed by:
//   node scripts/scan.mjs --new-watchlist
import { writeFile } from 'node:fs/promises';
import { manifest, tarball } from '../lib/registry.mjs';
import { readTarball } from '../lib/tar.mjs';

const SIZE = 20_000;
const m = await manifest('download-counts');
const files = readTarball(await tarball(m.dist.tarball), { maxFile: Infinity });
const counts = JSON.parse(files.get('counts.json').content.toString('utf8'));
const top = Object.entries(counts).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, SIZE);
const head = `# The ${SIZE.toLocaleString('en-US')} most downloaded npm packages, with monthly downloads.\n# Source: npm package download-counts ${m.version} (MIT). Sorted by downloads.\n`;
await writeFile(new URL('../data/watchlist.tsv', import.meta.url), head + top.map((x) => x.join('\t')).join('\n') + '\n');
console.log(`Wrote ${top.length} packages from download-counts ${m.version}.`);
