import duckdb from 'duckdb';
assert.ok(new duckdb.Database(':memory:'));
