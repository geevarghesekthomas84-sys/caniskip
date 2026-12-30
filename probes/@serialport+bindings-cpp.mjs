import { autoDetect } from '@serialport/bindings-cpp';
assert.ok(autoDetect().list);
