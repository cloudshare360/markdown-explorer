const path = require('path');
const { safePath } = require('../../src/lib/paths');

const ROOT = path.resolve('/tmp/me-root');

describe('safePath', () => {
  test('empty/undefined rel resolves to root', () => {
    expect(safePath(ROOT, '')).toBe(ROOT);
    expect(safePath(ROOT, null)).toBe(ROOT);
    expect(safePath(ROOT, undefined)).toBe(ROOT);
  });

  test('rejects traversal outside root', () => {
    expect(safePath(ROOT, '..')).toBeNull();
    expect(safePath(ROOT, '../etc')).toBeNull();
    expect(safePath(ROOT, 'a/../../b')).toBeNull();
    expect(safePath(ROOT, '../../etc/passwd')).toBeNull();
  });

  test('allows relative paths within root', () => {
    expect(safePath(ROOT, 'bin')).toBe(path.join(ROOT, 'bin'));
    expect(safePath(ROOT, 'sub/notes.md')).toBe(path.join(ROOT, 'sub', 'notes.md'));
    expect(safePath(ROOT, 'a/../b')).toBe(path.join(ROOT, 'b'));
  });

  test('accepts absolute paths inside root and rejects outside', () => {
    expect(safePath(ROOT, path.join(ROOT, 'sub', 'x.md'))).toBe(path.join(ROOT, 'sub', 'x.md'));
    expect(safePath(ROOT, '/etc/passwd')).toBeNull();
    expect(safePath(ROOT, '/tmp/me-root-sibling')).toBeNull();
  });

  test('root itself is always allowed', () => {
    expect(safePath(ROOT, ROOT)).toBe(ROOT);
  });
});
