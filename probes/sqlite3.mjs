import sqlite3 from 'sqlite3';
await new Promise((ok, no) => new sqlite3.Database(':memory:', (e) => (e ? no(e) : ok())));
