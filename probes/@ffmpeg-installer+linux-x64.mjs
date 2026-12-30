import { execFileSync } from 'node:child_process';
assert.match(execFileSync('node_modules/@ffmpeg-installer/linux-x64/ffmpeg', ['-version'], { encoding: 'utf8' }), /ffmpeg version/);
