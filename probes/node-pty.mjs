import pty from 'node-pty';
const p = pty.spawn('echo', ['hi'], {});
const out = await new Promise((r) => p.onData(r));
assert.match(out, /hi/);
process.exit(0);
