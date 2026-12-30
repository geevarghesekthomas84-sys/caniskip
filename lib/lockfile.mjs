// Reads a lockfile and returns [{ name, version, hasScript }]. hasScript is
// true/false when the lockfile says so (npm only), otherwise undefined.
// Runs in Node and in the browser, so there are no imports.

const NAME = /^(@[\w.~-]+\/)?[\w.~-]+$/;

function fromNpm(lock) {
  const out = [];
  if (lock.packages) {
    for (const [path, entry] of Object.entries(lock.packages)) {
      const at = path.lastIndexOf('node_modules/');
      if (at === -1 || entry.link) continue;
      out.push({ name: entry.name ?? path.slice(at + 13), version: entry.version, hasScript: Boolean(entry.hasInstallScript) });
    }
    return out;
  }
  const walk = (deps = {}) => {
    for (const [name, entry] of Object.entries(deps)) {
      const alias = /^npm:(.+)@([^@]+)$/.exec(entry.version ?? '');
      out.push({ name: alias?.[1] ?? name, version: alias?.[2] ?? entry.version });
      walk(entry.dependencies);
    }
  };
  walk(lock.dependencies);
  return out;
}

function fromPnpm(text) {
  const out = [];
  let inside = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\S/.test(line)) inside = /^(packages|snapshots):/.test(line);
    if (!inside) continue;
    // Keys look like  /esbuild@0.21.5:   'esbuild@0.21.5':   '@swc/core@1.7.0(peer@1)':   /esbuild/0.14.0:
    const key = /^ {2}'?\/?((?:@[^/@'\s]+\/)?[^/@'\s]+)[@/](\d[^('\s:]*)[^\s]*:/.exec(line);
    if (key) out.push({ name: key[1], version: key[2] });
  }
  return out;
}

function fromYarn(text) {
  const out = [];
  let name = null;
  for (const line of text.split(/\r?\n/)) {
    if (/^\S.*:$/.test(line) && !line.startsWith('#')) {
      const first = line.replace(/^"|"?:$/g, '').split(/",\s*"|,\s*/)[0].replace(/"/g, '');
      const spec = /^(@?[^@]+)@(?:npm:)?(?:((?:@[^/]+\/)?[^@]+)@(?=[\d^~*<>=]))?/.exec(first);
      name = spec ? spec[2] ?? spec[1] : null;
      if (/@(workspace|patch|portal|link):/.test(first)) name = null;
      continue;
    }
    const version = /^\s{2}version:?\s+"?([^"\s]+)"?/.exec(line);
    if (version && name) {
      out.push({ name, version: version[1] });
      name = null;
    }
  }
  return out;
}

function fromBun(text) {
  // bun.lock is JSON with trailing commas.
  const lock = JSON.parse(text.replace(/,(\s*[}\]])/g, '$1'));
  return Object.values(lock.packages ?? {}).flatMap(([id]) => {
    const at = String(id).lastIndexOf('@');
    return at > 0 && /^\d/.test(id.slice(at + 1)) ? [{ name: id.slice(0, at), version: id.slice(at + 1) }] : [];
  });
}

export function parseLockfile(text) {
  let kind;
  let found;
  const start = text.trimStart();
  if (start.startsWith('{')) {
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {}
    if (json && 'lockfileVersion' in json && ('packages' in json || 'dependencies' in json) && !('workspaces' in json)) {
      kind = 'npm';
      found = fromNpm(json);
    } else if (/"workspaces"/.test(text) && /"packages"/.test(text)) {
      kind = 'bun';
      found = fromBun(text);
    }
  } else if (/^lockfileVersion:/m.test(text)) {
    kind = 'pnpm';
    found = fromPnpm(text);
  } else if (/yarn lockfile v1/.test(text) || /^__metadata:/m.test(text)) {
    kind = 'yarn';
    found = fromYarn(text);
  }
  if (!kind) {
    throw new Error('This does not look like a package-lock.json, pnpm-lock.yaml, yarn.lock or bun.lock file.');
  }
  const seen = new Map();
  for (const p of found) if (p.version && NAME.test(p.name)) seen.set(`${p.name}@${p.version}`, p);
  return { kind, packages: [...seen.values()] };
}
