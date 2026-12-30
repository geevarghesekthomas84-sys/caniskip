import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';

// A stand-in registry that is busy at first, breaks once, and does not know one package.
const seen = {};
const server = createServer((req, res) => {
  const name = req.url.split('/')[1];
  seen[name] = (seen[name] ?? 0) + 1;
  if (name === 'gone') return res.writeHead(404).end('{}');
  if (name === 'busy' && seen[name] === 1) return res.writeHead(429, { 'retry-after': '1' }).end('slow down');
  if (name === 'broken' && seen[name] === 1) return res.writeHead(502).end('oops');
  if (name === 'cut' && seen[name] === 1) return res.writeHead(200).end('{"half":');
  res.writeHead(200).end(JSON.stringify({ name, version: '1.0.0' }));
});

let registry;
before(async () => {
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  process.env.CANISKIP_REGISTRY = `http://127.0.0.1:${server.address().port}`;
  registry = await import('../lib/registry.mjs');
});
after(() => server.close());

test('waits when the registry is busy, then carries on', async () => {
  const start = Date.now();
  assert.equal((await registry.manifest('busy')).name, 'busy');
  assert.ok(Date.now() - start >= 900);
});

test('tries again after an error or a cut-off answer', async () => {
  assert.equal((await registry.manifest('broken')).name, 'broken');
  assert.equal((await registry.manifest('cut')).name, 'cut');
});

test('an unknown package is null, not an error', async () => {
  assert.equal(await registry.manifest('gone'), null);
  assert.equal(seen.gone, 1);
});
