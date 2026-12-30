import xml from 'libxmljs2';
assert.equal(xml.parseXml('<a>1</a>').root().text(), '1');
