import hana from '@sap/hana-client';
assert.equal(typeof hana.createConnection().connect, 'function');
