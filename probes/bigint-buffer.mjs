import { toBigIntBE } from 'bigint-buffer';
assert.equal(toBigIntBE(Buffer.from([1, 0])), 256n);
