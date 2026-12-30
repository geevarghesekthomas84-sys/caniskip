import argon2 from 'argon2';
assert.ok(await argon2.verify(await argon2.hash('x'), 'x'));
