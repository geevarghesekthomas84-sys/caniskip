// needs: tree-sitter
import Parser from 'tree-sitter';
import yaml from '@tree-sitter-grammars/tree-sitter-yaml';
const parser = new Parser();
parser.setLanguage(yaml);
assert.equal(parser.parse('a: 1').rootNode.hasError, false);
