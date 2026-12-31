// Compares the packages in a lockfile with the index, and writes the config.
// Shared by the command line and the website. No imports, on purpose.

const parts = (v) => v.split(/[-+]/)[0].split('.').map(Number);
export const compareVersions = (a, b) => {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
};

export function check(packages, index, retired) {
  const byName = new Map(index.packages.map((p) => [p.name, p]));
  const old = new Map(retired.map((r) => [r.name, r]));
  const result = [];
  for (const { name, version, hasScript } of packages) {
    if (hasScript === false) continue;
    const entry = byName.get(name);
    const gone = old.get(name);
    if (entry) {
      // An approval counts for the exact version we read, and for no other.
      const read = entry.reviewed === version;
      const other = read ? '' : `We read ${entry.reviewed ?? 'no version of it'}, not ${version}.`;
      if (entry.verdict === 'allow' && !read) {
        result.push({
          name,
          version,
          verdict: 'unreviewed',
          does: other,
          without: `${entry.reviewed ? `${entry.reviewed} breaks without its script. ` : ''}Read the script of ${version} before you allow it.`,
          entry,
        });
      } else result.push({ name, version, verdict: entry.verdict, does: [entry.does, other].filter(Boolean).join(' '), without: entry.without, entry });
    } else if (gone && compareVersions(version, gone.last) <= 0) {
      result.push({
        name,
        version,
        verdict: 'upgrade',
        does: `Version ${version} still has an install script.`,
        without: `Version ${gone.first_without} and later do not. Upgrade and there is nothing to approve.`,
      });
    } else if (hasScript) {
      result.push({
        name,
        version,
        verdict: 'unknown',
        does: 'Has an install script, but is not in the index yet.',
        without: 'Read the script before you decide.',
      });
    }
  }
  const order = ['allow', 'unreviewed', 'depends', 'upgrade', 'unsettled', 'unknown', 'skip'];
  return result.sort((a, b) => order.indexOf(a.verdict) - order.indexOf(b.verdict) || (a.name < b.name ? -1 : 1));
}

export function config(results, tool) {
  const allow = results.filter((r) => r.verdict === 'allow');
  const skipNames = [...new Set(results.filter((r) => r.verdict === 'skip').map((r) => r.name))];
  const allowNames = [...new Set(allow.map((r) => r.name))];
  // A name cannot be denied and allowed at once.
  const deny = skipNames.filter((n) => !allowNames.includes(n));
  const pinned = allow.map((r) => `${r.name}@${r.version}`);
  if (tool === 'pnpm') {
    const key = (k) => (/^[@]/.test(k) || /\s/.test(k) ? `'${k}'` : k);
    const lines = [...pinned.map((p) => `  ${key(p)}: true`), ...deny.map((n) => `  ${key(n)}: false`)];
    return { file: 'pnpm-workspace.yaml', text: lines.length ? `allowBuilds:\n${lines.join('\n')}\n` : 'allowBuilds: {}\n' };
  }
  if (tool === 'bun') {
    // Bun trusts a name, not a version. So every version in the lockfile has to be one we read.
    const trusted = allowNames.filter((n) => results.every((r) => r.name !== n || r.verdict === 'allow'));
    const note = trusted.length ? 'Bun cannot pin a version here. It will also run the script of a later version, so check again when you update.' : undefined;
    return { file: 'package.json', text: JSON.stringify({ trustedDependencies: trusted }, null, 2) + '\n', ...(note ? { note } : {}) };
  }
  if (tool === 'yarn') {
    const meta = Object.fromEntries([...pinned.map((p) => [p, { built: true }]), ...deny.map((n) => [n, { built: false }])]);
    return { file: 'package.json', text: JSON.stringify({ dependenciesMeta: meta }, null, 2) + '\n' };
  }
  const scripts = Object.fromEntries([...pinned.map((p) => [p, true]), ...deny.map((n) => [n, false])]);
  return { file: 'package.json', text: JSON.stringify({ allowScripts: scripts }, null, 2) + '\n' };
}
