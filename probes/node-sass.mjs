import sass from 'node-sass';
assert.match(String(sass.renderSync({ data: 'a{b:c}' }).css), /b: c/);
