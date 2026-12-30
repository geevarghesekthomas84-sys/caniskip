import { compress, decompress } from '@mongodb-js/zstd';
assert.equal(String(await decompress(await compress(Buffer.from('hi')))), 'hi');
