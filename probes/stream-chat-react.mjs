// needs: react@19 react-dom@19 stream-chat
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { LoadingIndicator } from 'stream-chat-react';
assert.match(renderToString(createElement(LoadingIndicator)), /svg|div/);
