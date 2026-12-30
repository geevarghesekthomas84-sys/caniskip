import ort from 'onnxruntime-node';
assert.ok(ort.listSupportedBackends().some((b) => b.name === 'cpu'));
