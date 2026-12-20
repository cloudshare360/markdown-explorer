const { test } = require('node:test');
const assert = require('node:assert');
const { spawn } = require('child_process');
const { mkdtemp, writeFile, mkdir, rm } = require('fs/promises');
const { join } = require('path');
const { tmpdir } = require('os');

test('server api integration (spawned server)', async () => {
  const PORT = 18099;
  const root = await mkdtemp(join(tmpdir(), 'me-integration-'));
  await mkdir(join(root, 'sub'), { recursive: true });
  await writeFile(join(root, 'README.md'), '# Hello World\n');
  await writeFile(join(root, 'pixel.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
  await writeFile(join(root, 'blob.unknown'), Buffer.from([0, 1, 2, 3, 0, 255, 254, 10]));
  await writeFile(join(root, 'big.txt'), 'line\n'.repeat(450000));
  await writeFile(join(root, 'sub', 'notes.md'), '# notes\n');

  const server = spawn('node', [join(__dirname, '..', 'bin', 'markdown-explorer.js'), root, '-p', String(PORT)], {
    stdio: ['ignore', 'ignore', 'pipe'],
  });

  try {
    // wait for server ready
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try {
        const r = await fetch(`http://localhost:${PORT}/api/tree?path=`);
        if (r.ok) { ready = true; break; }
      } catch (e) {}
      await new Promise(res => setTimeout(res, 100));
    }
    assert.strictEqual(ready, true, 'server did not start');

    // GET /api/tree root -> 200, children sorted dirs first then alphabetical
    let r = await fetch(`http://localhost:${PORT}/api/tree?path=`);
    assert.strictEqual(r.status, 200);
    let data = await r.json();
    assert.strictEqual(data.path, '');
    assert.strictEqual(data.root, root);
    assert.ok(Array.isArray(data.children));
    const names = data.children.map(c => c.name);
    assert.ok(names.includes('README.md'), 'README.md at root');
    assert.ok(names.includes('sub'), 'sub dir at root');
    const sub = data.children.find(c => c.name === 'sub');
    assert.strictEqual(sub.type, 'dir');
    assert.strictEqual(sub.lazy, true);
    const readme = data.children.find(c => c.name === 'README.md');
    assert.strictEqual(readme.type, 'file');

    // GET /api/tree subdir -> 200, path 'sub', children notes.md
    r = await fetch(`http://localhost:${PORT}/api/tree?path=sub`);
    assert.strictEqual(r.status, 200);
    data = await r.json();
    assert.strictEqual(data.path, 'sub');
    assert.strictEqual(data.root, root);
    assert.deepStrictEqual(data.children.map(c => c.name), ['notes.md']);

    // GET /api/tree path escaping root -> 403
    r = await fetch(`http://localhost:${PORT}/api/tree?path=../..`);
    assert.strictEqual(r.status, 403);
    data = await r.json();
    assert.ok(data.error);

    // GET /api/file valid markdown
    r = await fetch(`http://localhost:${PORT}/api/file?path=README.md`);
    assert.strictEqual(r.status, 200);
    data = await r.json();
    assert.strictEqual(data.content, '# Hello World\n');

    // GET /api/file missing -> 404
    r = await fetch(`http://localhost:${PORT}/api/file?path=missing.md`);
    assert.strictEqual(r.status, 404);

    // GET /api/file path escaping root -> 403
    r = await fetch(`http://localhost:${PORT}/api/file?path=../package.json`);
    assert.strictEqual(r.status, 403);

    // GET /api/file binary content (unknown extension / extensionless) -> 415
    r = await fetch(`http://localhost:${PORT}/api/file?path=blob.unknown`);
    assert.strictEqual(r.status, 415);
    data = await r.json();
    assert.strictEqual(data.binary, true);

    // GET /api/file too large -> 413 with size and max
    r = await fetch(`http://localhost:${PORT}/api/file?path=big.txt`);
    assert.strictEqual(r.status, 413);
    data = await r.json();
    assert.strictEqual(data.error, 'File too large');
    assert.ok(data.size > data.max);

    // GET /api/file ranged chunks (offset + limit)
    r = await fetch(`http://localhost:${PORT}/api/file?path=big.txt&offset=0&limit=1000`);
    assert.strictEqual(r.status, 200);
    data = await r.json();
    assert.strictEqual(data.content.length, 1000);
    assert.strictEqual(data.nextOffset, 1000);
    assert.strictEqual(data.eof, false);
    assert.ok(data.size > 2 * 1024 * 1024);
    r = await fetch(`http://localhost:${PORT}/api/file?path=big.txt&offset=${data.nextOffset}&limit=1000`);
    data = await r.json();
    assert.strictEqual(data.offset, 1000);
    assert.strictEqual(data.content.length, 1000);
    assert.strictEqual(data.eof, false);
    r = await fetch(`http://localhost:${PORT}/api/file?path=big.txt&offset=${data.size}&limit=1000`);
    data = await r.json();
    assert.strictEqual(data.eof, true);
    assert.strictEqual(data.content, '');

    // PUT /api/file valid text
    r = await fetch(`http://localhost:${PORT}/api/file?path=README.md`, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain' },
      body: '# Updated content',
    });
    assert.strictEqual(r.status, 200);
    data = await r.json();
    assert.strictEqual(data.ok, true);
    assert.strictEqual(data.path, 'README.md');
    assert.strictEqual(data.bytes, '# Updated content'.length);

    // confirm file updated via GET
    r = await fetch(`http://localhost:${PORT}/api/file?path=README.md`);
    data = await r.json();
    assert.strictEqual(data.content, '# Updated content');

    // GET /api/raw image -> bytes with image content-type
    r = await fetch(`http://localhost:${PORT}/api/raw?path=pixel.png`);
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.headers.get('content-type'), 'image/png');
    const png = Buffer.from(await r.arrayBuffer());
    assert.strictEqual(png.subarray(1, 4).toString('ascii'), 'PNG');

    // GET /api/raw missing -> 404
    r = await fetch(`http://localhost:${PORT}/api/raw?path=missing.png`);
    assert.strictEqual(r.status, 404);

    // GET /api/raw path escaping root -> 403
    r = await fetch(`http://localhost:${PORT}/api/raw?path=../package.json`);
    assert.strictEqual(r.status, 403);

    // GET /api/state
    r = await fetch(`http://localhost:${PORT}/api/state`);
    assert.strictEqual(r.status, 200);
    data = await r.json();
    assert.strictEqual(data.file, null);
    assert.deepStrictEqual(data.expanded, []);

    // PUT /api/state -> persist
    r = await fetch(`http://localhost:${PORT}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: 'README.md', expanded: ['sub'] }),
    });
    assert.strictEqual(r.status, 200);
    data = await r.json();
    assert.strictEqual(data.ok, true);

    r = await fetch(`http://localhost:${PORT}/api/state`);
    assert.strictEqual(r.status, 200);
    data = await r.json();
    assert.strictEqual(data.file, 'README.md');
    assert.deepStrictEqual(data.expanded, ['sub']);

  } finally {
    server.kill('SIGTERM');
    await rm(root, { recursive: true, force: true });
    try { require('node:fs').unlinkSync('/tmp/markdown-explorer-state.json'); } catch (e) {}
  }
}, { timeout: 15000 });
