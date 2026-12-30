import ssh2 from 'ssh2';
const { private: key } = ssh2.utils.generateKeyPairSync('ed25519');
assert.ok(!(ssh2.utils.parseKey(key) instanceof Error));
