const fs = require('fs');
const os = require('os');
const path = require('path');
const { EventEmitter } = require('events');
const { handleTree } = require('../../src/routes/tree');
const { handleState } = require('../../src/routes/state');
const { handleFile } = require('../../src/routes/file');
const { handleRaw } = require('../../src/routes/raw');
const { handleStatic } = require('../../src/routes/static');
const { STATE_FILE } = require('../../src/lib/constants');

function mockRes() {
  let resolveDone;
  const res = {
    code: null,
    headers: null,
    body: null,
    ended: false,
    done: new Promise(r => { resolveDone = r; }),
    writeHead(code, headers) { res.code = code; res.headers = headers; },
    end(body) { res.body = body; res.ended = true; resolveDone(); }
  };
  return res;
}

function mockReq(method, body) {
  const req = new EventEmitter();
  req.method = method;
  req.url = '/';
  if (body !== undefined) {
    process.nextTick(() => {
      req.emit('data', body);
      req.emit('end');
    });
  }
  return req;
}

function jsonUrl(pathAndQuery) {
  return new URL('http://localhost' + pathAndQuery);
}

describe('routes', () => {
  let root;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'me-routes-'));
    fs.mkdirSync(path.join(root, 'sub'));
    fs.writeFileSync(path.join(root, 'README.md'), '# Hello\n');
    fs.writeFileSync(path.join(root, 'sub', 'notes.md'), '# notes\n');
    fs.writeFileSync(path.join(root, 'blob.bin'), Buffer.from([0, 1, 2, 3, 0]));
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  describe('handleTree', () => {
    test('lists root with relative paths and absolute root', () => {
      const res = mockRes();
      handleTree(mockReq('GET'), res, { root, url: jsonUrl('/api/tree?path=') });
      expect(res.code).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.path).toBe('');
      expect(body.root).toBe(root);
      expect(body.children.map(c => c.name)).toEqual(['sub', 'blob.bin', 'README.md']);
    });

    test('lists a subdirectory', () => {
      const res = mockRes();
      handleTree(mockReq('GET'), res, { root, url: jsonUrl('/api/tree?path=sub') });
      const body = JSON.parse(res.body);
      expect(res.code).toBe(200);
      expect(body.path).toBe('sub');
      expect(body.children).toEqual([{ type: 'file', name: 'notes.md', path: 'sub/notes.md' }]);
    });

    test('rejects traversal, non-directory and missing paths', () => {
      let res = mockRes();
      handleTree(mockReq('GET'), res, { root, url: jsonUrl('/api/tree?path=../..') });
      expect(res.code).toBe(403);

      res = mockRes();
      handleTree(mockReq('GET'), res, { root, url: jsonUrl('/api/tree?path=README.md') });
      expect(res.code).toBe(400);

      res = mockRes();
      handleTree(mockReq('GET'), res, { root, url: jsonUrl('/api/tree?path=missing') });
      expect(res.code).toBe(404);
    });
  });

  describe('handleFile', () => {
    test('reads a text file', async () => {
      const res = mockRes();
      handleFile(mockReq('GET'), res, { root, url: jsonUrl('/api/file?path=README.md') });
      await res.done;
      expect(res.code).toBe(200);
      expect(JSON.parse(res.body)).toEqual({ path: 'README.md', content: '# Hello\n' });
    });

    test('rejects binary content', async () => {
      const res = mockRes();
      handleFile(mockReq('GET'), res, { root, url: jsonUrl('/api/file?path=blob.bin') });
      await res.done;
      expect(res.code).toBe(415);
      expect(JSON.parse(res.body)).toEqual({ error: 'Binary file not editable', binary: true });
    });

    test('returns ranged chunks with offset/limit', async () => {
      fs.writeFileSync(path.join(root, 'big.txt'), '0123456789');
      const res = mockRes();
      handleFile(mockReq('GET'), res, { root, url: jsonUrl('/api/file?path=big.txt&offset=2&limit=4') });
      await res.done;
      expect(res.code).toBe(200);
      expect(JSON.parse(res.body)).toEqual({ path: 'big.txt', content: '2345', offset: 2, nextOffset: 6, size: 10, eof: false });

      const res2 = mockRes();
      handleFile(mockReq('GET'), res2, { root, url: jsonUrl('/api/file?path=big.txt&offset=6&limit=100') });
      await res2.done;
      expect(JSON.parse(res2.body)).toEqual({ path: 'big.txt', content: '6789', offset: 6, nextOffset: 10, size: 10, eof: true });

      const res3 = mockRes();
      handleFile(mockReq('GET'), res3, { root, url: jsonUrl('/api/file?path=big.txt&offset=10&limit=5') });
      await res3.done;
      expect(JSON.parse(res3.body)).toEqual({ path: 'big.txt', content: '', offset: 10, nextOffset: 10, size: 10, eof: true });
    });

    test('writes a file with PUT', async () => {
      const res = mockRes();
      handleFile(mockReq('PUT', '# Updated'), res, { root, url: jsonUrl('/api/file?path=README.md') });
      await res.done;
      expect(res.code).toBe(200);
      expect(JSON.parse(res.body)).toEqual({ ok: true, path: 'README.md', bytes: 9 });
      expect(fs.readFileSync(path.join(root, 'README.md'), 'utf8')).toBe('# Updated');
    });

    test('errors for missing, traversal and unsupported method', async () => {
      let res = mockRes();
      handleFile(mockReq('GET'), res, { root, url: jsonUrl('/api/file?path=missing.md') });
      await res.done;
      expect(res.code).toBe(404);

      res = mockRes();
      handleFile(mockReq('GET'), res, { root, url: jsonUrl('/api/file?path=../package.json') });
      expect(res.code).toBe(403);

      res = mockRes();
      handleFile(mockReq('DELETE'), res, { root, url: jsonUrl('/api/file?path=README.md') });
      expect(res.code).toBe(405);
    });
  });

  describe('handleRaw', () => {
    test('serves bytes with content type by extension', async () => {
      fs.writeFileSync(path.join(root, 'pixel.png'), Buffer.from([137, 80, 78, 71]));
      const res = mockRes();
      handleRaw(mockReq('GET'), res, { root, url: jsonUrl('/api/raw?path=pixel.png') });
      await res.done;
      expect(res.code).toBe(200);
      expect(res.headers['Content-Type']).toBe('image/png');
      expect(Buffer.from(res.body).subarray(1, 4).toString('ascii')).toBe('PNG');
    });

    test('errors for missing and traversal', async () => {
      let res = mockRes();
      handleRaw(mockReq('GET'), res, { root, url: jsonUrl('/api/raw?path=missing.png') });
      await res.done;
      expect(res.code).toBe(404);

      res = mockRes();
      handleRaw(mockReq('GET'), res, { root, url: jsonUrl('/api/raw?path=../x') });
      expect(res.code).toBe(403);
    });
  });

  describe('handleState', () => {
    let backup = null;
    beforeAll(() => {
      try { backup = fs.readFileSync(STATE_FILE, 'utf8'); } catch (e) { backup = null; }
      try { fs.unlinkSync(STATE_FILE); } catch (e) {}
    });
    afterAll(() => {
      try { fs.unlinkSync(STATE_FILE); } catch (e) {}
      if (backup !== null) fs.writeFileSync(STATE_FILE, backup);
    });

    test('GET returns default state', () => {
      const res = mockRes();
      handleState(mockReq('GET'), res);
      expect(res.code).toBe(200);
      expect(JSON.parse(res.body)).toEqual({ file: null, expanded: [] });
    });

    test('PUT stores JSON and rejects invalid JSON', async () => {
      let res = mockRes();
      handleState(mockReq('PUT', JSON.stringify({ file: 'README.md', expanded: ['sub'] })), res);
      await res.done;
      expect(res.code).toBe(200);
      expect(JSON.parse(res.body)).toEqual({ ok: true });

      const getRes = mockRes();
      handleState(mockReq('GET'), getRes);
      expect(JSON.parse(getRes.body)).toEqual({ file: 'README.md', expanded: ['sub'] });

      res = mockRes();
      handleState(mockReq('PUT', '{bad'), res);
      await res.done;
      expect(res.code).toBe(400);
    });

    test('unsupported method -> 405', () => {
      const res = mockRes();
      handleState(mockReq('POST'), res);
      expect(res.code).toBe(405);
    });
  });

  describe('handleStatic', () => {
    test('serves index.html at / and assets from frontend dir', async () => {
      let res = mockRes();
      handleStatic(mockReq('GET'), res, { url: jsonUrl('/') });
      await res.done;
      expect(res.code).toBe(200);
      expect(res.headers['Content-Type']).toBe('text/html; charset=utf-8');
      expect(String(res.body)).toContain('Markdown Explorer');

      res = mockRes();
      handleStatic(mockReq('GET'), res, { url: jsonUrl('/css/main.css') });
      await res.done;
      expect(res.code).toBe(200);
      expect(res.headers['Content-Type']).toBe('text/css; charset=utf-8');

      res = mockRes();
      handleStatic(mockReq('GET'), res, { url: jsonUrl('/js/main.js') });
      await res.done;
      expect(res.code).toBe(200);
      expect(res.headers['Content-Type']).toBe('text/javascript; charset=utf-8');
    });

    test('rejects traversal, unknown files and serves favicon 204', async () => {
      let res = mockRes();
      handleStatic(mockReq('GET'), res, { url: jsonUrl('/..%2F..%2Fpackage.json') });
      expect(res.code).toBe(403);

      res = mockRes();
      handleStatic(mockReq('GET'), res, { url: jsonUrl('/nope.txt') });
      await res.done;
      expect(res.code).toBe(404);

      res = mockRes();
      handleStatic(mockReq('GET'), res, { url: jsonUrl('/favicon.ico') });
      expect(res.code).toBe(204);
    });
  });
});
