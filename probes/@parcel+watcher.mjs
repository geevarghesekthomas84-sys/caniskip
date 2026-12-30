import watcher from '@parcel/watcher';
const sub = await watcher.subscribe('.', () => {});
await sub.unsubscribe();
