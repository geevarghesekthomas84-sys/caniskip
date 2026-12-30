// needs: prisma@7
// The engine is fetched by the first Prisma command that needs it.
assert.match(run('prisma', 'version'), /Schema Engine\s+: schema-engine-cli/);
