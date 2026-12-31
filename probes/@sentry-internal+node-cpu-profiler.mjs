import * as m from '@sentry-internal/node-cpu-profiler';
assert.ok(m.CpuProfilerBindings ?? m.default?.CpuProfilerBindings);
