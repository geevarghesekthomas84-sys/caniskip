import pb from '@launchql/protobufjs';
const T = pb.parse('syntax="proto3"; message T { string a = 1; }').root.lookupType('T');
assert.equal(T.decode(T.encode({ a: 'x' }).finish()).a, 'x');
