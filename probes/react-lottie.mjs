// needs: react@18 react-dom@18
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import lottie from 'react-lottie';
assert.match(renderToString(createElement(lottie.default ?? lottie, { options: { animationData: {} } })), /<div/);
