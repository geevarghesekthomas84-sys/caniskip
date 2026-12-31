import { existsSync } from 'node:fs';
import { chromium } from 'playwright-chromium';
assert.ok(existsSync(chromium.executablePath()), 'Error: the browser is not there');
