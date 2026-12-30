import { getLlama } from 'node-llama-cpp';
assert.ok(await getLlama({ build: 'never', gpu: false }));
process.exit(0);
