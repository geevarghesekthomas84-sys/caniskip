import inspect from '@contrast/fn-inspect';
function hello() {}
assert.equal(inspect.funcInfo(hello).method, 'hello');
