import * as zmq from 'zeromq';
const s = new zmq.Push();
await s.bind('tcp://127.0.0.1:*');
s.close();
