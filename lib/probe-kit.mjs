// Preloaded into every probe. Gives probes `run(bin, ...args)` and `assert`.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

globalThis.assert = assert;
globalThis.run = (bin, ...args) =>
  execFileSync(join('node_modules', '.bin', bin), args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 40_000,
  });
