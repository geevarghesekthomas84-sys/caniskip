import { checksums } from 'aws-crt';
assert.equal(checksums.crc32('hi'), 3633523372);
process.exit(0);
