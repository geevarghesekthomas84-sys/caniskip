import { execFileSync } from 'node:child_process';
assert.match(execFileSync('node_modules/@ffprobe-installer/linux-x64/ffprobe', ['-version'], { encoding: 'utf8' }), /ffprobe version/);
