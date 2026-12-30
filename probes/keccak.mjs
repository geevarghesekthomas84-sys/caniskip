import keccak from 'keccak';
assert.equal(keccak('keccak256').update('').digest('hex').slice(0, 8), 'c5d24601');
