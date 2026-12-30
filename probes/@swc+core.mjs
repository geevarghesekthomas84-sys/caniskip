import { transformSync } from '@swc/core';
assert.match(transformSync('const f = () => 1', { jsc: { target: 'es5' } }).code, /function/);
