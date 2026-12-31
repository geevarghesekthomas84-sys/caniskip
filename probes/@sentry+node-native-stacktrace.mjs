import { Worker } from 'node:worker_threads';
import { registerThread } from '@sentry/node-native-stacktrace';
registerThread();
const worker = new Worker("const { captureStackTrace } = require('@sentry/node-native-stacktrace'); require('node:worker_threads').parentPort.postMessage(captureStackTrace());", { eval: true });
const [stacks] = await (await import('node:events')).once(worker, 'message');
assert.ok(Object.keys(stacks).length);
