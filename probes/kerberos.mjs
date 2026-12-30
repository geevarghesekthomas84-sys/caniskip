import kerberos from 'kerberos';
assert.equal(typeof kerberos.initializeClient, 'function');
await kerberos.initializeClient('a@b', {}).catch((e) => assert.doesNotMatch(String(e), /find module|bindings/i));
