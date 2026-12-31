import { ExactMatch } from 'autoevals';
assert.equal((await ExactMatch({ output: 'a', expected: 'a' })).score, 1);
