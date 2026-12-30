import leveldown from 'leveldown';
const db = leveldown('./db');
await new Promise((ok, no) => db.open((e) => (e ? no(e) : ok())));
