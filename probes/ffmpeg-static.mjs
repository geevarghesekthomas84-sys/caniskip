import { execFileSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';
assert.match(execFileSync(ffmpeg, ['-version'], { encoding: 'utf8' }), /ffmpeg version/);
