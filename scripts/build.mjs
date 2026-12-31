// Builds the website into dist/ and refreshes the tables in README.md.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { mergeReviews, waiting } from '../lib/merge.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const load = async (path) => JSON.parse(await read(path));
const out = async (path, text) => {
  const url = new URL(`dist/${path}`, root);
  await mkdir(new URL('.', url), { recursive: true });
  await writeFile(url, text);
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const { homepage, repository } = await load('package.json');
const repo = repository.url.replace(/^git\+|\.git$/g, '');
const index = await load('data/packages.json');
index.packages = mergeReviews(index.packages, await load('data/reviews.json'), await load('data/probes.json'));
await writeFile(new URL('data/packages.json', root), JSON.stringify(index, null, 1) + '\n');
const retired = await load('data/retired.json');
const changes = await load('data/changes.json');
const { packages } = index;

const todo = waiting(packages).map((p) => `- ${p.name} ${p.version}: ${p.disputed ? 'the test disagrees with the verdict' : p.review === 'none' ? 'new, not read yet' : p.review === 'changed' ? 'the script changed since the last review' : `approved for ${p.reviewed} only, this version is not read yet`}`);
console.log(todo.length ? `Waiting for a review:\n${todo.join('\n')}` : 'Every script in the index has been read.');
if (process.env.GITHUB_STEP_SUMMARY) await writeFile(process.env.GITHUB_STEP_SUMMARY, `### Waiting for a review\n${todo.join('\n') || 'Nothing.'}\n`, { flag: 'a' });

const VERDICTS = {
  skip: ['Skip it', 'works without its script'],
  depends: ['Depends', 'read the line and decide'],
  allow: ['Allow it', 'breaks without its script'],
  unsettled: ['Not settled', 'not tested or not read yet'],
};
const count = (v) => packages.filter((p) => p.verdict === v).length;
const day = new Date(index.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const total = index.checked.toLocaleString('en-US');
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

// Icons: Lucide (ISC) and Simple Icons (CC0), inlined as one sprite.
const names = (await readdir(new URL('site/icons', root))).filter((f) => f.endsWith('.svg'));
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${(
  await Promise.all(
    names.map(async (f) => {
      const svg = (await read(`site/icons/${f}`)).replace(/<!--.*?-->|<title>.*?<\/title>/gs, '');
      const inner = /<svg[^>]*>(.*)<\/svg>/s.exec(svg)[1].replace(/\s+/g, ' ').trim();
      const paint = f === 'github.svg' ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
      return `<symbol id="i-${f.slice(0, -4)}" viewBox="0 0 24 24" ${paint}>${inner}</symbol>`;
    }),
  )
).join('')}</svg>`;
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const tag = (v) => `<span class="tag ${v}">${icon(v)}${VERDICTS[v][0]}</span>`;
const slug = (name) => encodeURIComponent(name.replace('@', '').replace('/', '-'));

const basis = (p) => {
  if (!p.tested) return `${icon('read')} We read the script. No test yet.`;
  const t = p.tested;
  const what = t.result === 'works' ? 'It worked.' : `It failed${t.error ? `: <code>${esc(t.error.replace(/\.? Tried:$/, ''))}</code>` : '.'}`;
  return `${icon('tested')} Installed ${esc(t.version)} with scripts off and used it on ${esc(t.platform)}, Node.js ${esc(t.node)}, ${esc(t.date)}. ${what}`;
};
const facts = (p) => `
  <dt>Script</dt><dd>${Object.entries(p.hooks).map(([h, c]) => `${h}: <code>${esc(c)}</code>`).join('<br>')}</dd>
  <dt>How we know</dt><dd>${basis(p)}</dd>
  <dt>Version read</dt><dd>${esc(p.reviewed ?? 'None yet')}${p.reviewed && p.reviewed !== p.version ? ` <strong>Not ${esc(p.version)}, the current version${p.review === 'changed' ? ', which changed the script' : ''}.</strong>` : ''}</dd>
  <dt>Downloads</dt><dd>${p.downloads.toLocaleString('en-US')} a month, number ${p.rank.toLocaleString('en-US')} on npm</dd>
  <dt>Read it yourself</dt><dd><a href="https://www.npmjs.com/package/${esc(p.name)}/v/${esc(p.version)}?activeTab=code">Code on npm</a></dd>`;
const row = (p) => `<li data-v="${p.verdict}" data-n="${esc(p.name)}"><details class="row" id="${esc(p.name)}"><summary><span class="name">${esc(p.name)}</span>${tag(p.verdict)}<span class="say"><b>${esc(p.does)}</b><span>${esc(p.without)}</span></span><span class="plus">${icon('plus')}</span></summary><dl class="more">${facts(p)}<dt>Link</dt><dd><a href="p/${slug(p.name)}/">Page for ${esc(p.name)}</a></dd></dl></details></li>`;

// Square-root scale: the most downloaded packages get the most room.
const x = (rank) => (Math.sqrt(rank / index.checked) * 1000).toFixed(1);
const bars = packages
  .map((p) => `<rect class="${p.verdict}" x="${x(p.rank)}" width="2.6" height="100" data-n="${esc(p.name)}" data-r="${p.rank}"/>`)
  .join('');

const CHANGE = { added: 'started running a script on install', removed: 'no longer runs a script on install', changed: 'changed its install script' };
const logOf = (list) => list.length
  ? `<ol class="log">${list.map((c) => `<li><time>${c.date}</time><strong>${esc(c.name)}</strong> ${esc(c.version)} ${CHANGE[c.type]}.</li>`).join('')}</ol>`
  : '<p class="intro">No changes since the first full scan on 30 December 2026. When a popular package adds, drops or edits its install script, it shows up here the same day.</p>';

const page = ({ title, description, path, base, body }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${homepage}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${homepage}preview.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}favicon.svg">
<link rel="alternate" type="application/rss+xml" title="Install script changes" href="${base}changes.xml">
<meta name="theme-color" content="#d9e2e8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14191d" media="(prefers-color-scheme: dark)">
<link rel="preload" href="${base}fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}style.css">
</head>
<body>
${sprite}
<div class="wrap">
${body}
<footer>
  <span>Updated ${day}</span>
  <a href="${base}data/packages.json">Data as JSON</a>
  <a href="${base}changes/">What changed</a>
  <a href="${repo}/blob/main/CONTRIBUTING.md">Correct a verdict</a>
  <span>MIT licence. Icons by <a href="https://lucide.dev">Lucide</a>.</span>
</footer>
</div>
</body>
</html>
`;
const top = (base) => `<header class="top"><a class="mark" href="${base || './'}">caniskip</a><nav><a class="wide" href="${base}#list">All packages</a><a class="wide" href="${base}#gone">Old advice</a><a href="${base}changes/">Changes</a><a href="${repo}">${icon('github')}GitHub</a></nav></header>`;

const template = await read('site/index.html');
const fill = { TOP: top(''), TOTAL: total, SCRIPTS: packages.length, SKIP: count('skip'), BARS: bars, TESTED: packages.filter((p) => p.tested).length, LOG: logOf(changes.slice(0, 10)),
  ROWS: packages.map(row).join('\n'),
  FILTERS: `<button type="button" aria-pressed="true" data-f="">All <span>${packages.length}</span></button>` + Object.entries(VERDICTS).map(([v, [label]]) => `<button type="button" class="${v}" aria-pressed="false" data-f="${v}">${icon(v)}${label} <span>${count(v)}</span></button>`).join(''),
  GONE: retired.map((r) => `<li><b>${esc(r.name)}</b><span>no script since ${esc(r.first_without)}</span></li>`).join('') };
const body = template.replace(/\{\{icon:(\w+)\}\}/g, (_, n) => icon(n)).replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k]);

await rm(new URL('dist', root), { recursive: true, force: true });
await out('index.html', page({ title: 'caniskip: which npm install scripts can you skip?', description: `${packages.length} of the ${total} most downloaded npm packages run a script on install. See what each one does and whether you can skip it.`, path: '', base: '', body }));
for (const p of packages) {
  await out(`p/${decodeURIComponent(slug(p.name))}/index.html`, page({
    title: `Can I skip the ${p.name} install script?`,
    description: `${VERDICTS[p.verdict][0]}. ${p.does} ${p.without}`,
    path: `p/${slug(p.name)}/`, base: '../../',
    body: `<main class="label">${top('../../')}<div class="single"><h1>Can I skip the ${esc(p.name)} install script?</h1>${tag(p.verdict)}<p>${esc(p.does)}</p><p>${p.verdict === 'allow' ? 'Without it: ' : 'If you skip it: '}${esc(p.without)}</p></div><dl class="more">${facts(p)}</dl></main>`,
  }));
}
await out('changes/index.html', page({
  title: 'Install script changes on npm',
  description: 'Popular npm packages that added, dropped or edited an install script, day by day.',
  path: 'changes/', base: '../',
  body: `<main class="label">${top('../')}<div class="single"><h1>What changed</h1><p>Popular npm packages that started running an install script, stopped, or edited theirs. Checked every day.</p>${logOf(changes)}</div><div class="single"><h2>Follow the changes</h2><p>Paste this address into a feed reader app, such as Feedly or Inoreader. It looks like plain text if you open it in a browser.</p><p><code>${homepage}changes.xml</code></p></div></main>`,
}));
const rss = changes.slice(0, 50).map((c) => `<item><title>${esc(c.name)} ${esc(c.version)} ${CHANGE[c.type]}</title><link>${homepage}p/${slug(c.name)}/</link><guid isPermaLink="false">${esc(c.type)}-${esc(c.name)}-${esc(c.version)}</guid><pubDate>${new Date(c.date).toUTCString()}</pubDate></item>`).join('');
await out('changes.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>caniskip: install script changes on npm</title><link>${homepage}</link><description>Popular npm packages that added, dropped or edited an install script.</description>${rss}</channel></rss>\n`);
await out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'changes/', ...packages.map((p) => `p/${slug(p.name)}/`)].map((u) => `<url><loc>${homepage}${u}</loc></url>`).join('')}</urlset>\n`);
for (const f of ['style.css', 'app.js', 'fonts', 'favicon.svg', 'preview.png']) await cp(new URL(`site/${f}`, root), new URL(`dist/${f}`, root), { recursive: true }).catch((e) => console.warn(e.message));
for (const f of ['check.mjs', 'lockfile.mjs']) await cp(new URL(`lib/${f}`, root), new URL(`dist/lib/${f}`, root));
for (const f of ['packages.json', 'retired.json', 'changes.json']) await cp(new URL(`data/${f}`, root), new URL(`dist/data/${f}`, root));

// README tables
const cell = (s) => String(s).replace(/\|/g, '\\|');
const MARK = { skip: 'Skip', depends: 'Depends', allow: '**Allow**', unsettled: 'Not settled' };
const table = [
  `**${day}:** ${packages.length} of the ${total} most downloaded npm packages run a script on install. ${count('skip')} you can skip, ${count('allow')} you should allow, ${count('depends')} depend on your setup, ${count('unsettled')} are not settled yet.`, '',
  '| Package | Verdict | What the script does | If you skip it |', '| :-- | :-- | :-- | :-- |',
  ...packages.slice(0, 40).map((p) => `| [${cell(p.name)}](${homepage}p/${slug(p.name)}/) | ${MARK[p.verdict]} | ${cell(p.does)} | ${cell(p.without)} |`), '',
  `[See all ${packages.length} packages](${homepage}#list)`,
].join('\n');
const goneTable = ['| Package | Last version with a script | First version without |', '| :-- | :-- | :-- |', ...retired.map((r) => `| ${cell(r.name)} | ${r.last} | ${r.first_without} |`)].join('\n');
const readme = await read('README.md').catch(() => '');
const swap = (text, name, value) => text.replace(new RegExp(`(<!-- ${name}:start -->).*?(<!-- ${name}:end -->)`, 's'), (_, a, b) => `${a}\n${value}\n${b}`);
if (readme) await writeFile(new URL('README.md', root), swap(swap(readme, 'index', table), 'retired', goneTable));
console.log(`Built ${plural(packages.length + 2, 'page')}.`);
