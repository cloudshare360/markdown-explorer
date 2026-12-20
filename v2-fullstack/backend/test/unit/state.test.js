const fs = require('fs');
const { STATE_FILE } = require('../../src/lib/constants');
const { loadState, saveState } = require('../../src/lib/state');

describe('state persistence', () => {
  let backup = null;

  beforeAll(() => {
    try { backup = fs.readFileSync(STATE_FILE, 'utf8'); } catch (e) { backup = null; }
    try { fs.unlinkSync(STATE_FILE); } catch (e) {}
  });

  afterAll(() => {
    try { fs.unlinkSync(STATE_FILE); } catch (e) {}
    if (backup !== null) fs.writeFileSync(STATE_FILE, backup);
  });

  test('loadState returns default when no state file exists', () => {
    const loaded = loadState();
    expect(loaded).toEqual({ file: null, expanded: [] });
  });

  test('saveState/loadState roundtrip', () => {
    const st = { file: 'README.md', expanded: ['dir1', 'dir2'], treeWidth: 300 };
    saveState(st);
    expect(loadState()).toEqual(st);
  });

  test('loadState returns default on corrupted state file', () => {
    fs.writeFileSync(STATE_FILE, '{not json');
    expect(loadState()).toEqual({ file: null, expanded: [] });
  });
});
