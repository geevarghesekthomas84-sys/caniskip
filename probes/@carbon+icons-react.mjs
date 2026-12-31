// needs: react react-dom
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Add } from '@carbon/icons-react';
assert.match(renderToString(createElement(Add)), /<svg/);
