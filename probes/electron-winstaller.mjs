import { existsSync } from 'node:fs';
assert.ok(existsSync('node_modules/electron-winstaller/vendor/7z.exe'), 'vendor/7z.exe is missing');
