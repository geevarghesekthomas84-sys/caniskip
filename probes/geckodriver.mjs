import * as geckodriver from 'geckodriver';
// The driver is downloaded the first time start() runs, with or without the script.
assert.equal(typeof geckodriver.start, 'function');
