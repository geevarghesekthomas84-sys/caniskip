import ivm from 'isolated-vm';
const isolate = new ivm.Isolate();
assert.equal(isolate.createContextSync().evalSync('6 * 7'), 42);
