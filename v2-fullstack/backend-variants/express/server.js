// markdown-explorer — Express.js backend variant
// Implements the same API contract as v2-fullstack/backend/ (see docs/URL-DESIGN.md)
// Framework-free reference: backend/src/{app,routes,lib}/*
'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');

const IGNORE_DIRS = new Set(['node_modules', '.git', 'data', 'build', 'dist', 'target', '.terraform', '.kilo']);
const MAX_READ = 2 * 1024 * 1024;
const MAX_WRITE = 10 * 1024 * 1024;
const MAX_RAW = 25 * 1024 * 1024;
const PROBE_BYTES = 8192;
const STATE_FILE = '/tmp/markdown-explorer-state.json';

const RAW_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif'
};

const STATIC_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function send(res, code, body, type) {
  res.set('Cache-Control', 'no-store').set('Content-Type', type).status(code).send(body);
}

function json(res, code, obj) {
  send(res, code, JSON.stringify(obj), 'application/json');
}

function ignored(name) {
  return name.startsWith('.')
    || IGNORE_DIRS.has(name)
    || name === 'terraform.tfstate'
    || name === 'terraform.tfstate.backup'
    || /\.tfstate/.test(name);
}

function safePath(root, rel) {
  if (!rel) return root;
  const abs = path.resolve(root, rel);
  const rootPrefix = root.endsWith(path.sep) ? root : root + path.sep;
  if (abs !== root && !abs.startsWith(rootPrefix)) return null;
  return abs;
}

function buildTree(dir, rel, lazy) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return []; }
  entries = entries.filter(e => !ignored(e.name));
  entries.sort((a, b) => {
    if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  const out = [];
  for (const e of entries) {
    const childRel = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) out.push({ type: 'dir', name: e.name, path: childRel, lazy });
    else if (e.isFile()) out.push({ type: 'file', name: e.name, path: childRel });
  }
  return out;
}

function isBinaryBuffer(buf) {
  if (!buf || !buf.length) return false;
  if (buf.includes(0)) return true;
  let suspicious = 0;
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b < 7 || (b > 14 && b < 32)) suspicious++;
  }
  return suspicious / buf.length > 0.3;
}

function readRange(file, start, length) {
  return new Promise((resolve, reject) => {
    fs.open(file, 'r', (err, fd) => {
      if (err) return reject(err);
      const chunks = [];
      let total = 0;
      const step = () => {
        const remaining = length - total;
        if (remaining <= 0) { fs.close(fd, () => resolve(Buffer.concat(chunks))); return; }
        const buf = Buffer.alloc(Math.min(65536, remaining));
        fs.read(fd, buf, 0, buf.length, start + total, (rerr, n) => {
          if (rerr) { fs.close(fd, () => reject(rerr)); return; }
          if (n === 0) { fs.close(fd, () => resolve(Buffer.concat(chunks))); return; }
          chunks.push(buf.subarray(0, n));
          total += n;
          step();
        });
      };
      step();
    });
  });
}

function utf8SafeLength(buf, atEof) {
  if (atEof || !buf.length) return buf.length;
  let i = buf.length - 1;
  let cont = 0;
  while (i >= 0 && cont < 3 && (buf[i] & 0xC0) === 0x80) { i--; cont++; }
  if (i < 0) return buf.length;
  const b = buf[i];
  let need = 1;
  if ((b & 0xE0) === 0xC0) need = 2;
  else if ((b & 0xF0) === 0xE0) need = 3;
  else if ((b & 0xF8) === 0xF0) need = 4;
  const have = buf.length - i;
  if (need > 1 && have < need) return i;
  return buf.length;
}

function loadState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (e) { return { file: null, expanded: [] }; }
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state));
}

function createApp(root) {
  const app = express();

  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // GET /api/tree
  app.get('/api/tree', (req, res) => {
    const rel = req.query.path || '';
    const abs = safePath(root, rel);
    if (!abs) return json(res, 403, { error: 'Forbidden path' });
    try {
      const stat = fs.statSync(abs);
      if (!stat.isDirectory()) return json(res, 400, { error: 'Not a directory' });
      const relOut = path.relative(root, abs);
      return json(res, 200, { path: relOut, root, children: buildTree(abs, relOut, true) });
    } catch (e) {
      return json(res, 404, { error: String(e) });
    }
  });

  // GET /api/file
  app.get('/api/file', async (req, res) => {
    const rel = req.query.path;
    const abs = safePath(root, rel);
    if (!abs) return json(res, 403, { error: 'Forbidden path' });
    try {
      const st = await fs.promises.stat(abs);
      if (!st.isFile()) return json(res, 404, { error: 'Not found' });
      const relOut = path.relative(root, abs);
      const probe = await fs.promises.readFile(abs, { encoding: null }).then(b => b.subarray(0, PROBE_BYTES));
      if (isBinaryBuffer(probe)) return json(res, 415, { error: 'Binary file not editable', binary: true });
      const hasOffset = req.query.offset != null;
      const hasLimit = req.query.limit != null;
      if (hasOffset || hasLimit) {
        const offset = Math.max(0, parseInt(req.query.offset || '0', 10) || 0);
        const limit = Math.min(1024 * 1024, Math.max(1, parseInt(req.query.limit || '65536', 10) || 65536));
        if (offset >= st.size) return json(res, 200, { path: relOut, content: '', offset, nextOffset: st.size, size: st.size, eof: true });
        const buf = await fs.promises.readFile(abs, { encoding: null }).then(b => b.subarray(offset, Math.min(offset + limit, st.size)));
        const atEof = offset + buf.length >= st.size;
        let safeLen = utf8SafeLength(buf, atEof);
        if (safeLen === 0) safeLen = buf.length;
        return json(res, 200, {
          path: relOut, content: buf.subarray(0, safeLen).toString('utf8'), offset,
          nextOffset: offset + safeLen, size: st.size, eof: offset + safeLen >= st.size
        });
      }
      if (st.size > MAX_READ) return json(res, 413, { error: 'File too large', size: st.size, max: MAX_READ });
      const data = await fs.promises.readFile(abs, 'utf8');
      return json(res, 200, { path: relOut, content: data });
    } catch (e) {
      return json(res, 404, { error: 'Not found' });
    }
  });

  // PUT /api/file
  app.put('/api/file', express.text({ type: 'text/plain', limit: MAX_WRITE }), (req, res) => {
    const rel = req.query.path;
    const abs = safePath(root, rel);
    if (!abs) return json(res, 403, { error: 'Forbidden path' });
    const body = req.body;
    if (body.length > MAX_WRITE) return json(res, 413, { error: 'Too large' });
    fs.writeFile(abs, body, 'utf8', err => {
      if (err) return json(res, 500, { error: String(err) });
      json(res, 200, { ok: true, path: path.relative(root, abs), bytes: body.length });
    });
  });

  // GET /api/raw
  app.get('/api/raw', async (req, res) => {
    const rel = req.query.path;
    const abs = safePath(root, rel);
    if (!abs) return json(res, 403, { error: 'Forbidden path' });
    try {
      const st = await fs.promises.stat(abs);
      if (!st.isFile()) return json(res, 404, { error: 'Not found' });
      if (st.size > MAX_RAW) return json(res, 413, { error: 'File too large' });
      const data = await fs.promises.readFile(abs);
      res.set('Cache-Control', 'no-store').set('Content-Type', RAW_TYPES[path.extname(abs).toLowerCase()] || 'application/octet-stream').status(200).send(data);
    } catch (e) {
      return json(res, 404, { error: 'Not found' });
    }
  });

  // GET /api/state
  app.get('/api/state', (req, res) => json(res, 200, loadState()));

  // PUT /api/state
  app.put('/api/state', express.json({ limit: MAX_WRITE }), (req, res) => {
    try { saveState(req.body); return json(res, 200, { ok: true }); } catch (e) { return json(res, 400, { error: String(e) }); }
  });

  // GET /favicon.ico
  app.get('/favicon.ico', (req, res) => res.status(204).end());

  // Static files from frontend/
  const FRONTEND_DIR = path.join(__dirname, '..', '..', 'frontend');
  app.get('*', (req, res, next) => {
    const p = req.path;
    if (p.startsWith('/api/')) return next();
    const rel = p === '/' ? 'index.html' : p.slice(1);
    const abs = path.resolve(FRONTEND_DIR, rel);
    if (abs !== FRONTEND_DIR && !abs.startsWith(FRONTEND_DIR + path.sep)) return send(res, 403, 'Forbidden', 'text/plain');
    fs.stat(abs, (err, st) => {
      if (err || !st.isFile()) return send(res, 404, 'Not found', 'text/plain');
      fs.readFile(abs, (err2, data) => {
        if (err2) return send(res, 500, 'Read failed', 'text/plain');
        const type = STATIC_TYPES[path.extname(abs).toLowerCase()] || 'application/octet-stream';
        send(res, 200, data, type);
      });
    });
  });

  return app;
}

function main(args) {
  let port = 8088;
  let root = process.cwd();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-p' || a === '--port') { port = parseInt(args[i + 1], 10); i++; }
    else if (a === '-h' || a === '--help') { console.log('Usage: markdown-explorer [folder] [-p port]'); process.exit(0); }
    else root = path.resolve(a);
  }
  const app = createApp(root);
  const server = app.listen(port, () => {
    console.log('markdown-explorer serving ' + root + ' on http://localhost:' + port);
  });
  return server;
}

if (require.main === module) {
  main(process.argv.slice(2));
}

module.exports = { createApp, main };
