import valid from 'utf-8-validate';
import build from 'node-gyp-build';
assert.ok(build('node_modules/utf-8-validate'));
assert.equal(valid(Buffer.from('ok')), true);
