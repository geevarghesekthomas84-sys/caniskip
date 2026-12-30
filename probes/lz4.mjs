import lz4 from 'lz4';
assert.equal(String(lz4.decode(lz4.encode(Buffer.from('hi')))), 'hi');
