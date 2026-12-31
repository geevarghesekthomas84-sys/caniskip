process.env.OPENSSL_CONF = '/dev/null'; // it cannot read the settings of a current OpenSSL
assert.match(run('phantomjs', '--version'), /^2\./);
