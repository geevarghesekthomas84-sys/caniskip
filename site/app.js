import { check, config } from './lib/check.mjs';
import { parseLockfile } from './lib/lockfile.mjs';

const $ = (id) => document.getElementById(id);
const rows = [...document.querySelectorAll('#rows > li[data-v]')];
const bars = [...document.querySelectorAll('.bars rect')];
const buttons = [...document.querySelectorAll('.filters button')];
const barText = $('bar').textContent;
let verdict = '';

function filter() {
  const q = $('q').value.trim().toLowerCase();
  let shown = 0;
  rows.forEach((li, i) => {
    const hit = (!verdict || li.dataset.v === verdict) && li.dataset.n.toLowerCase().includes(q);
    li.hidden = !hit;
    bars[i].classList.toggle('dim', !hit);
    shown += hit;
  });
  $('none').hidden = shown > 0;
  $('found').textContent = !q ? 'Searches the list below.' : shown === 0 ? 'No script to approve, or not in the index.' : `${shown} ${shown === 1 ? 'match' : 'matches'} in the list below.`;
}

function open(name) {
  const row = document.getElementById(name);
  if (!row) return;
  if (row.closest('li').hidden) {
    $('q').value = '';
    choose('');
  }
  row.open = true;
  row.scrollIntoView({ block: 'center' });
  row.querySelector('summary').focus({ preventScroll: true });
}

function choose(value) {
  verdict = value;
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === value)));
  filter();
}

$('q').addEventListener('input', filter);
$('q').addEventListener('keydown', (e) => {
  const first = rows.find((li) => !li.hidden);
  if (e.key === 'Enter' && $('q').value.trim() && first) open(first.dataset.n);
});
buttons.forEach((b) => b.addEventListener('click', () => choose(b.dataset.f)));
bars.forEach((bar) => {
  bar.addEventListener('pointerenter', () => ($('bar').textContent = `${bar.dataset.n}, number ${Number(bar.dataset.r).toLocaleString('en-US')}`));
  bar.addEventListener('pointerleave', () => ($('bar').textContent = barText));
  bar.addEventListener('click', () => open(bar.dataset.n));
});

const LABEL = { allow: 'Allow it', unreviewed: 'Not reviewed', depends: 'Depends', upgrade: 'Upgrade', unsettled: 'Not settled', unknown: 'Not in index', skip: 'Skip it' };
const ICON = { unknown: 'unsettled', unreviewed: 'unsettled' };
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const icon = (name) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
};

async function checkFile(file) {
  const box = $('result');
  box.hidden = false;
  box.replaceChildren(el('p', { textContent: `Reading ${file.name}` }));
  try {
    const { kind, packages } = parseLockfile(await file.text());
    const [index, retired] = await Promise.all(['packages', 'retired'].map((n) => fetch(`data/${n}.json`).then((r) => r.json())));
    const results = check(packages, index, retired);
    const snippet = config(results, kind);
    const yours = results.filter((r) => !['allow', 'skip'].includes(r.verdict)).length;
    const heading = el('h2', { textContent: results.length ? `${results.length} of ${packages.length} packages run an install script` : 'Nothing to approve' });
    const list = el('ul', { className: 'list' });
    for (const r of results) {
      list.append(
        el('li', {},
          el('span', { className: `tag ${r.verdict}` }, icon(ICON[r.verdict] ?? r.verdict), LABEL[r.verdict]),
          el('div', { className: 'say' }, el('b', { textContent: `${r.name} ${r.version}` }), el('span', { textContent: `${r.does} ${r.without}` }))),
      );
    }
    box.replaceChildren(heading, el('p', { className: 'hint', textContent: `From ${file.name}. ${yours ? `${yours} left out of the config below, because the choice is yours.` : ''}` }), list);
    if (results.length) {
      const copy = el('button', { type: 'button', className: 'button' }, icon('copy'), 'Copy');
      copy.addEventListener('click', async () => {
        await navigator.clipboard.writeText(snippet.text);
        copy.replaceChildren(icon('check'), 'Copied');
      });
      box.append(el('div', { className: 'snippet' }, el('header', {}, el('strong', { textContent: `Add this to ${snippet.file}` }), copy), el('pre', { textContent: snippet.text })));
      if (snippet.note) box.append(el('p', { className: 'hint', textContent: snippet.note }));
    }
  } catch (error) {
    box.replaceChildren(el('h2', { textContent: 'Could not read that file' }), el('p', { className: 'hint', textContent: error.message }));
  }
  box.scrollIntoView({ block: 'start' });
}

const drop = $('drop');
drop.addEventListener('click', () => $('file').click());
$('file').addEventListener('change', (e) => {
  if (e.target.files[0]) checkFile(e.target.files[0]);
  e.target.value = '';
});
addEventListener('dragover', (e) => {
  e.preventDefault();
  drop.classList.add('over');
});
addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) drop.classList.remove('over');
});
addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  if (e.dataTransfer.files[0]) checkFile(e.dataTransfer.files[0]);
});

addEventListener('hashchange', () => open(decodeURIComponent(location.hash.slice(1))));
if (location.hash) open(decodeURIComponent(location.hash.slice(1)));
