import { createCanvas } from 'canvas';
assert.ok(createCanvas(10, 10).toBuffer('image/png').length > 50);
