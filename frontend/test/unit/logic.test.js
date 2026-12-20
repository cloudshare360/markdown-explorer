import { describe, test, expect } from '@jest/globals';
import {
  extOf, isMarkdown, isImage, escapeHtml, normalizeRel, formatSize, displayPathFor, snippetFor
} from '../../js/logic.js';

describe('extOf', () => {
  test('returns lowercased last extension', () => {
    expect(extOf('README.md')).toBe('md');
    expect(extOf('archive.tar.GZ')).toBe('gz');
    expect(extOf('file.JSON')).toBe('json');
  });
  test('returns empty string when no extension', () => {
    expect(extOf('Makefile')).toBe('');
    expect(extOf('')).toBe('');
    expect(extOf(undefined)).toBe('');
  });
});

describe('isMarkdown / isImage', () => {
  test('markdown extensions', () => {
    expect(isMarkdown('a.md')).toBe(true);
    expect(isMarkdown('a.markdown')).toBe(true);
    expect(isMarkdown('a.mdown')).toBe(true);
    expect(isMarkdown('a.txt')).toBe(false);
    expect(isMarkdown('dir.md/file')).toBe(false);
  });
  test('image extensions', () => {
    expect(isImage('a.png')).toBe(true);
    expect(isImage('a.JPG')).toBe(true);
    expect(isImage('a.jpeg')).toBe(true);
    expect(isImage('a.svg')).toBe(true);
    expect(isImage('a.webp')).toBe(true);
    expect(isImage('a.gif')).toBe(true);
    expect(isImage('a.txt')).toBe(false);
  });
});

describe('escapeHtml', () => {
  test('escapes & < >', () => {
    expect(escapeHtml('<a href="x">&</a>')).toBe('&lt;a href="x"&gt;&amp;&lt;/a&gt;');
    expect(escapeHtml('plain')).toBe('plain');
  });
});

describe('normalizeRel', () => {
  test('collapses slashes, dots and parent segments', () => {
    expect(normalizeRel('')).toBe('');
    expect(normalizeRel('a/b')).toBe('a/b');
    expect(normalizeRel('/a/b/')).toBe('a/b');
    expect(normalizeRel('./a//b/./c')).toBe('a/b/c');
    expect(normalizeRel('a/../b')).toBe('b');
    expect(normalizeRel('a/b/../..')).toBe('');
    expect(normalizeRel('../a')).toBe('a');
  });
});

describe('formatSize', () => {
  test('bytes, KB and MB', () => {
    expect(formatSize(512)).toBe('512 B');
    expect(formatSize(2048)).toBe('2 KB');
    expect(formatSize(2 * 1024 * 1024)).toBe('2.0 MB');
    expect(formatSize(2250000)).toBe('2.1 MB');
  });
});

describe('displayPathFor', () => {
  test('joins root and relative path', () => {
    expect(displayPathFor('sub/a.md', '/Users/sri/ws')).toBe('/Users/sri/ws/sub/a.md');
    expect(displayPathFor('', '/Users/sri/ws/')).toBe('/Users/sri/ws');
    expect(displayPathFor('', '')).toBe('/');
  });
});

describe('snippetFor', () => {
  test('wraps selection per command', () => {
    expect(snippetFor('bold', 'x')).toBe('**x**');
    expect(snippetFor('italic', 'x')).toBe('*x*');
    expect(snippetFor('strike', 'x')).toBe('~~x~~');
    expect(snippetFor('code', 'x')).toBe('`x`');
    expect(snippetFor('h1', 'x')).toBe('# x');
    expect(snippetFor('h2', 'x')).toBe('## x');
    expect(snippetFor('h3', 'x')).toBe('### x');
    expect(snippetFor('ul', 'x')).toBe('- x');
    expect(snippetFor('ol', 'x')).toBe('1. x');
    expect(snippetFor('quote', 'x')).toBe('> x');
    expect(snippetFor('codeblock', 'x')).toBe('```\nx\n```');
    expect(snippetFor('link', 'x')).toBe('[x](url)');
    expect(snippetFor('image', 'x')).toBe('![x](url)');
    expect(snippetFor('table', 'x')).toBe('| col1 | col2 |\n| --- | --- |\n| x |');
    expect(snippetFor('hr', 'x')).toBe('---');
    expect(snippetFor('undo', 'x')).toBe('x');
    expect(snippetFor('unknown', 'x')).toBe('x');
  });
});
