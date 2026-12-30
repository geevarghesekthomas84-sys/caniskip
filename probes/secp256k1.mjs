import secp from 'secp256k1';
assert.equal(secp.publicKeyCreate(new Uint8Array(32).fill(1)).length, 33);
