const fs = require('fs');
const os = require('os');
const path = require('path');
const { ignored, buildTree } = require('../../src/lib/tree');

describe('ignored', () => {
  test.each([
    ['node_modules', true],
    ['.git', true],
    ['.env', true],
    ['data', true],
    ['build', true],
    ['dist', true],
    ['target', true],
    ['.terraform', true],
    ['.kilo', true],
    ['terraform.tfstate', true],
    ['terraform.tfstate.backup', true],
    ['notes.tfstate', true],
    ['README.md', false],
    ['src', false],
    ['main.tf', false]
  ])('ignored(%s) === %s', (name, expected) => {
    expect(ignored(name)).toBe(expected);
  });
});

describe('buildTree', () => {
  let tmp;
  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'me-tree-'));
    fs.mkdirSync(path.join(tmp, 'node_modules'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'sub'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'alpha'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'b.md'), 'b');
    fs.writeFileSync(path.join(tmp, 'a.md'), 'a');
    fs.writeFileSync(path.join(tmp, '.hidden'), 'h');
  });
  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  test('lists one level sorted dirs-first then alphabetical, filters ignored', () => {
    const children = buildTree(tmp, '', true);
    expect(children.map(c => c.name)).toEqual(['alpha', 'sub', 'a.md', 'b.md']);
    const sub = children.find(c => c.name === 'sub');
    expect(sub).toEqual({ type: 'dir', name: 'sub', path: 'sub', lazy: true });
    const file = children.find(c => c.name === 'a.md');
    expect(file).toEqual({ type: 'file', name: 'a.md', path: 'a.md' });
    expect(file.lazy).toBeUndefined();
  });

  test('prefixes child paths with the relative base', () => {
    const children = buildTree(path.join(tmp, 'sub'), 'sub', true);
    expect(children).toEqual([]);
    fs.writeFileSync(path.join(tmp, 'sub', 'notes.md'), 'n');
    const subChildren = buildTree(path.join(tmp, 'sub'), 'sub', true);
    expect(subChildren).toEqual([{ type: 'file', name: 'notes.md', path: 'sub/notes.md' }]);
  });

  test('returns empty array for a missing directory', () => {
    expect(buildTree(path.join(tmp, 'does-not-exist'), '', true)).toEqual([]);
  });
});
