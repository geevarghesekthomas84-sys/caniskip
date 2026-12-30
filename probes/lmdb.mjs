import { open } from 'lmdb';
const db = open({ path: './db' });
await db.put('a', 1);
assert.equal(db.get('a'), 1);
await db.close();
