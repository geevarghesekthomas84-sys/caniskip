const REGISTRY = 'https://registry.npmjs.org';
export const HOOKS = ['preinstall', 'install', 'postinstall'];

async function get(url, options = {}, tries = 4) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { ...options, signal: AbortSignal.timeout(60_000) });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`${res.status} from ${url}`);
      return res;
    } catch (error) {
      if (attempt >= tries) throw error;
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
  }
}

const encode = (name) => name.replace('/', '%2f');

export async function manifest(name, version = 'latest') {
  const res = await get(`${REGISTRY}/${encode(name)}/${version}`);
  return res && res.json();
}

export async function packument(name) {
  const res = await get(`${REGISTRY}/${encode(name)}`, {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
  });
  return res && res.json();
}

export async function tarball(url) {
  const res = await get(url);
  return res && Buffer.from(await res.arrayBuffer());
}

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
