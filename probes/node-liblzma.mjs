import * as lzma from 'node-liblzma';
assert.equal(lzma.unxzSync(lzma.xzSync('hello')).toString(), 'hello');
