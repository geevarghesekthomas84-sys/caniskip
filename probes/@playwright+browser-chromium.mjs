// needs: playwright-core
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
assert.ok(existsSync(chromium.executablePath()), 'Error: the browser is not there');
