import bufferutil from 'bufferutil';
import build from 'node-gyp-build';
assert.ok(build('node_modules/bufferutil'));
const b = Buffer.from([1, 2]);
bufferutil.unmask(b, Buffer.from([1, 1, 1, 1]));
assert.deepEqual([...b], [0, 3]);
