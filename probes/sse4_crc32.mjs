import crc from 'sse4_crc32';
assert.equal(crc.calculate('123456789'), 0xe3069283);
