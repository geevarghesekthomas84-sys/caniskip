import { readFileSync } from 'node:fs';
assert.match(readFileSync('node_modules/@ibm/plex/css/ibm-plex.css', 'utf8'), /@font-face/);
