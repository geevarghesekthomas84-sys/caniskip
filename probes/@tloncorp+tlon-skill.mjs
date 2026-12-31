import { execFileSync } from 'node:child_process';
assert.match(execFileSync(process.execPath, ['node_modules/@tloncorp/tlon-skill/bin/tlon.js', '--help'], { encoding: 'utf8' }), /Usage/);
