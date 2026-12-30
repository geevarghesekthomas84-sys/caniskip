import unix from 'unix-dgram';
unix.createSocket('unix_dgram', () => {}).close();
