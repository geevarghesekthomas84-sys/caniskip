import { UserId } from '@matrix-org/matrix-sdk-crypto-nodejs';
assert.equal(new UserId('@a:example.org').localpart, 'a');
