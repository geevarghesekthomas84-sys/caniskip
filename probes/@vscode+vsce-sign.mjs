import { existsSync } from 'node:fs';
assert.ok(existsSync('node_modules/@vscode/vsce-sign/bin/vsce-sign'), 'bin/vsce-sign is missing');
