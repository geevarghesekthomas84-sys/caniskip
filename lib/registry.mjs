const REGISTRY = process.env.CANISKIP_REGISTRY ?? 'https://registry.npmjs.org';
export const HOOKS = ['preinstall', 'install', 'postinstall'];

// What the registry answered, by status. The scan prints this, so a slow day can be explained.
export const answers = {};
const count = (key) => (answers[key] = (answers[key] ?? 0) + 1);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// When the registry says "too many requests", every worker waits, not only the one that was told.
let pausedUntil = 0;

async function get(url, read, headers = {}, tries = 6) {
  for (let attempt = 1; ; attempt++) {
    while (Date.now() < pausedUntil) await sleep(pausedUntil - Date.now() + Math.random() * 250);
    let problem;
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
      count(res.status);
      if (res.ok) return await read(res);
      // Always finish the body. An unread one keeps its connection busy.
      await res.arrayBuffer();
      if (res.status === 404) return null;
      problem = new Error(`${res.status} from ${url}`);
      if (res.status === 429) {
        const wait = Math.min(Number(res.headers.get('retry-after')) || 5, 900) * 1000;
        pausedUntil = Math.max(pausedUntil, Date.now() + wait);
      }
    } catch (error) {
      count(error.name);
      problem = error;
    }
    if (attempt >= tries) throw problem;
    await sleep(Math.min(250 * 2 ** attempt, 8000));
  }
}

const encode = (name) => name.replace('/', '%2f');
const json = (res) => res.json();

export const manifest = (name, version = 'latest') => get(`${REGISTRY}/${encode(name)}/${version}`, json);

// The short form that "npm install" itself reads. It comes from the registry's cache, so it is
// the right thing to ask for in bulk. Asking for thousands of single manifests is not.
export const packument = (name) =>
  get(`${REGISTRY}/${encode(name)}`, json, { accept: 'application/vnd.npm.install-v1+json' });

export const tarball = (url) => get(url, async (res) => Buffer.from(await res.arrayBuffer()));

export const installHooks = (m) =>
  Object.fromEntries(HOOKS.filter((h) => m.scripts?.[h]).map((h) => [h, m.scripts[h]]));

export async function pool(items, size, fn) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i], i);
      }
    }),
  );
  return results;
}
