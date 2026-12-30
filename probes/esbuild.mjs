import { transformSync } from 'esbuild';
assert.match(transformSync('let x: number = 1', { loader: 'ts' }).code, /let x = 1/);
