import inspect from '@newrelic/fn-inspect';
function hello() {}
assert.equal(inspect.funcInfo(hello).method, 'hello');
