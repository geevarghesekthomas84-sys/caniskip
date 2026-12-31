// needs: playwright-core
import { existsSync } from 'node:fs';
import { webkit } from 'playwright-core';
assert.ok(existsSync(webkit.executablePath()), 'Error: the browser is not there');
