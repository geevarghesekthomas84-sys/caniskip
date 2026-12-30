import protobuf from '@apollo/protobufjs';
assert.ok(protobuf.parse('syntax = "proto3"; message A { string b = 1; }').root.lookupType('A'));
