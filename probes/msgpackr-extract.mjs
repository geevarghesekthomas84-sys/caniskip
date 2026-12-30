import { createRequire } from 'node:module';
assert.equal(typeof createRequire(import.meta.url)('msgpackr-extract').extractStrings, 'function');
