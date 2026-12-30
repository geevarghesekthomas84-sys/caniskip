import bcrypt from 'bcrypt';
assert.ok(bcrypt.compareSync('x', bcrypt.hashSync('x', 4)));
