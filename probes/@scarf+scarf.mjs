import { existsSync } from 'node:fs';
// Nothing to use: the package only contains the reporting script.
assert.ok(existsSync('node_modules/@scarf/scarf/report.js'));
