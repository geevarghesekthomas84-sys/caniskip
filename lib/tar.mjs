// Reads files out of an npm tarball in memory. Nothing is written to disk and
// nothing from the package is executed.
import { gunzipSync } from 'node:zlib';

const text = (buf, start, len) => {
  const slice = buf.subarray(start, start + len);
  const end = slice.indexOf(0);
  return slice.toString('utf8', 0, end === -1 ? len : end);
};

export function readTarball(gz, { maxFile = 2_000_000 } = {}) {
  const buf = gunzipSync(gz, { maxOutputLength: 1_500_000_000 });
  const files = new Map();
  let offset = 0;
  let longName = null;
  while (offset + 512 <= buf.length) {
    const name = text(buf, offset, 100);
    if (!name) break;
    const size = parseInt(text(buf, offset + 124, 12).trim() || '0', 8);
    const type = String.fromCharCode(buf[offset + 156] || 48);
    const prefix = text(buf, offset + 345, 155);
    const start = offset + 512;
    if (type === 'L') {
      longName = text(buf, start, size);
    } else if (type === 'x') {
      longName = /\d+ path=(.*)\n/.exec(buf.toString('utf8', start, start + size))?.[1] ?? null;
    } else {
      if (type === '0') {
        const full = longName ?? (prefix ? `${prefix}/${name}` : name);
        // npm tarballs wrap everything in one top folder, usually "package/"
        const path = full.replace(/^[^/]+\//, '');
        files.set(path, { size, content: size <= maxFile ? Buffer.from(buf.subarray(start, start + size)) : null });
      }
      longName = null;
    }
    offset = start + Math.ceil(size / 512) * 512;
  }
  return files;
}
