const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { ignored, safePath, buildTree, loadState, saveState } = require('../bin/markdown-explorer.js');

test('ignored filters dotfiles and ignored dirs', () => {
  assert.strictEqual(ignored('node_modules'), true);
  assert.strictEqual(ignored('.git'), true);
  assert.strictEqual(ignored('.env'), true);
  assert.strictEqual(ignored('data'), true);
  assert.strictEqual(ignored('build'), true);
  assert.strictEqual(ignored('dist'), true);
  assert.strictEqual(ignored('target'), true);
  assert.strictEqual(ignored('.terraform'), true);
  assert.strictEqual(ignored('terraform.tfstate'), true);
  assert.strictEqual(ignored('terraform.tfstate.backup'), true);
  assert.strictEqual(ignored('notes.tfstate'), true);
  assert.strictEqual(ignored('README.md'), false);
  assert.strictEqual(ignored('src/main.tf'), false);
});

test('safePath rejects traversal outside root', () => {
  assert.strictEqual(safePath('..'), null);
  assert.strictEqual(safePath('../etc'), null);
  assert.strictEqual(safePath('a/../../b'), null);
});

test('safePath allows relative paths within root', () => {
  const p = safePath('bin');
  assert.ok(p);
  assert.ok(p.startsWith(process.cwd()));
  assert.strictEqual(p.includes('..'), false);
});

test('buildTree lists files and dirs sorted, lazy flag only for dirs', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'me-build-'));
  fs.mkdirSync(path.join(tmp, 'node_modules'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'b.md'), 'b');
  fs.writeFileSync(path.join(tmp, 'a.md'), 'a');
  fs.mkdirSync(path.join(tmp, 'sub'));
  const children = buildTree(tmp, '', true);
  const names = children.map(c => c.name);
  assert.ok(!names.includes('node_modules'), 'node_modules must be ignored');
  assert.strictEqual(children.length, 3);
  assert.deepStrictEqual(names, ['sub', 'a.md', 'b.md']);
  const sub = children.find(c => c.name === 'sub');
  assert.strictEqual(sub.type, 'dir');
  assert.strictEqual(sub.lazy, true);
  const file = children.find(c => c.name === 'a.md');
  assert.strictEqual(file.type, 'file');
  assert.strictEqual(file.lazy, undefined);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('loadState/saveState roundtrip', () => {
  const st = { file: 'README.md', expanded: ['dir1'] };
  saveState(st);
  const loaded = loadState();
  assert.deepStrictEqual(loaded, st);
  // cleanup
  require('node:fs').unlinkSync('/tmp/markdown-explorer-state.json');
});

test('loadState returns default when no state file', () => {
  const loaded = loadState();
  assert.strictEqual(loaded.file, null);
  assert.deepStrictEqual(loaded.expanded, []);
});
