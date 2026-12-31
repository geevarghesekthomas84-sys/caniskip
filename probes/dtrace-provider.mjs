import d from 'dtrace-provider';
const p = d.createDTraceProvider('caniskip');
assert.ok(p.addProbe('one', 'int'));
p.enable();
