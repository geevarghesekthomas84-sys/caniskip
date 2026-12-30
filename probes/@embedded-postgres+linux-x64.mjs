import { execFileSync } from 'node:child_process';
const dir = 'node_modules/@embedded-postgres/linux-x64/native/bin/';
assert.match(execFileSync(dir + 'postgres', ['--version'], { encoding: 'utf8' }), /PostgreSQL/);
