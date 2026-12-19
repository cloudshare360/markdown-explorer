#!/usr/bin/env node
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
let port = 8088;
let root = process.cwd();
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '-p' || a === '--port') { port = parseInt(args[i + 1], 10); i++; }
  else if (a === '-h' || a === '--help') { console.log('Usage: markdown-explorer [folder] [-p port]'); process.exit(0); }
  else root = path.resolve(a);
}

const IGNORE_DIRS = new Set(['node_modules', '.git', 'data', 'build', 'dist', 'target', '.terraform', '.kilo']);
const MAX_READ = 2 * 1024 * 1024;
const MAX_WRITE = 10 * 1024 * 1024;
const MAX_RAW = 25 * 1024 * 1024;
const PROBE_BYTES = 8192;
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

function ignored(name) {
  if (name.startsWith('.')) return true;
  if (IGNORE_DIRS.has(name)) return true;
  if (name === 'terraform.tfstate' || name === 'terraform.tfstate.backup') return true;
  if (/\.tfstate/.test(name)) return true;
  return false;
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
    if (e.isDirectory()) {
      out.push({ type: 'dir', name: e.name, path: childRel, lazy });
    } else if (e.isFile()) {
      out.push({ type: 'file', name: e.name, path: childRel });
    }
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

function readRange(file, start, length, cb) {
  fs.open(file, 'r', (err, fd) => {
    if (err) return cb(err);
    const chunks = [];
    let total = 0;
    const step = () => {
      const remaining = length - total;
      if (remaining <= 0) { fs.close(fd, () => cb(null, Buffer.concat(chunks))); return; }
      const buf = Buffer.alloc(Math.min(65536, remaining));
      fs.read(fd, buf, 0, buf.length, start + total, (rerr, n) => {
        if (rerr) { fs.close(fd, () => cb(rerr)); return; }
        if (n === 0) { fs.close(fd, () => cb(null, Buffer.concat(chunks))); return; }
        chunks.push(buf.subarray(0, n));
        total += n;
        step();
      });
    };
    step();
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


const STATE_FILE = '/tmp/markdown-explorer-state.json';

function loadState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch (e) {
    return { file: null, expanded: [] };
  }
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state));
}

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

function json(res, code, obj) { send(res, code, JSON.stringify(obj), 'application/json'); }

function safePath(rel) {
  if (!rel) return root;
  const abs = path.resolve(root, rel);
  const rootPrefix = root.endsWith(path.sep) ? root : root + path.sep;
  if (abs !== root && !abs.startsWith(rootPrefix)) return null;
  return abs;
}

const indexHtml = path.join(__dirname, '..', 'public', 'index.html');

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const p = u.pathname;
  if (p === '/api/tree') {
    const rel = u.searchParams.get('path') || '';
    const abs = safePath(rel);
    if (!abs) return json(res, 403, { error: 'Forbidden path' });
    try {
      const stat = fs.statSync(abs);
      if (!stat.isDirectory()) return json(res, 400, { error: 'Not a directory' });
      const relOut = path.relative(root, abs);
      return json(res, 200, { path: relOut, root: root, children: buildTree(abs, relOut, true) });
    } catch (e) {
      return json(res, 404, { error: String(e) });
    }
  }
  if (p === '/api/state') {
    if (req.method === 'GET') {
      json(res, 200, loadState());
      return;
    }
    if (req.method === 'PUT') {
      let body = '';
      req.on('data', c => { body += c; });
      req.on('end', () => {
        try {
          const state = JSON.parse(body);
          saveState(state);
          json(res, 200, { ok: true });
        } catch (e) {
          json(res, 400, { error: String(e) });
        }
      });
      return;
    }
    return json(res, 405, { error: 'Method not allowed' });
  }
  if (p === '/api/file') {
    const rel = u.searchParams.get('path');
    const abs = safePath(rel);
    if (!abs) return json(res, 403, { error: 'Forbidden path' });
    if (req.method === 'GET') {
      fs.stat(abs, (err, st) => {
        if (err || !st.isFile()) return json(res, 404, { error: 'Not found' });
        const relOut = path.relative(root, abs);
        readRange(abs, 0, PROBE_BYTES, (perr, probe) => {
          if (perr) return json(res, 500, { error: String(perr) });
          if (isBinaryBuffer(probe)) return json(res, 415, { error: 'Binary file not editable', binary: true });
          if (u.searchParams.get('offset') != null || u.searchParams.get('limit') != null) {
            const offset = Math.max(0, parseInt(u.searchParams.get('offset') || '0', 10) || 0);
            const limit = Math.min(1024 * 1024, Math.max(1, parseInt(u.searchParams.get('limit') || '65536', 10) || 65536));
            if (offset >= st.size) return json(res, 200, { path: relOut, content: '', offset, nextOffset: st.size, size: st.size, eof: true });
            return readRange(abs, offset, Math.min(limit, st.size - offset), (rerr, buf) => {
              if (rerr) return json(res, 500, { error: String(rerr) });
              const atEof = offset + buf.length >= st.size;
              let safeLen = utf8SafeLength(buf, atEof);
              if (safeLen === 0) safeLen = buf.length;
              json(res, 200, { path: relOut, content: buf.subarray(0, safeLen).toString('utf8'), offset, nextOffset: offset + safeLen, size: st.size, eof: offset + safeLen >= st.size });
            });
          }
          if (st.size > MAX_READ) return json(res, 413, { error: 'File too large', size: st.size, max: MAX_READ });
          fs.readFile(abs, 'utf8', (err2, data) => {
            if (err2) return json(res, 500, { error: String(err2) });
            json(res, 200, { path: relOut, content: data });
          });
        });
      });
      return;
    }
    if (req.method === 'PUT') {
      let body = '';
      let tooBig = false;
      req.on('data', c => { body += c; if (body.length > MAX_WRITE) { tooBig = true; req.destroy(); } });
      req.on('end', () => {
        if (tooBig) return json(res, 413, { error: 'Too large' });
        fs.writeFile(abs, body, 'utf8', err3 => {
          if (err3) return json(res, 500, { error: String(err3) });
          json(res, 200, { ok: true, path: path.relative(root, abs), bytes: body.length });
        });
      });
      return;
    }
    return json(res, 405, { error: 'Method not allowed' });
  }
  if (p === '/api/raw') {
    const rel = u.searchParams.get('path');
    const abs = safePath(rel);
    if (!abs) return json(res, 403, { error: 'Forbidden path' });
    fs.stat(abs, (err, st) => {
      if (err || !st.isFile()) return json(res, 404, { error: 'Not found' });
      if (st.size > MAX_RAW) return json(res, 413, { error: 'File too large' });
      fs.readFile(abs, (err2, data) => {
        if (err2) return json(res, 500, { error: String(err2) });
        send(res, 200, data, RAW_TYPES[path.extname(abs).toLowerCase()] || 'application/octet-stream');
      });
    });
    return;
  }
  if (p === '/' || p === '/index.html') {
    fs.readFile(indexHtml, (err, data) => {
      if (err) return send(res, 500, 'index.html missing', 'text/plain');
      send(res, 200, data, 'text/html; charset=utf-8');
    });
    return;
  }
  if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
  send(res, 404, 'Not found', 'text/plain');
});

if (require.main === module) {
  server.listen(port, () => {
    console.log('markdown-explorer serving ' + root + ' on http://localhost:' + port);
  });
}

module.exports = { ignored, buildTree, safePath, loadState, saveState };
