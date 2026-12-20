const fs = require('fs');
const path = require('path');
const { STATIC_TYPES } = require('../lib/constants');
const { send } = require('../lib/respond');

const FRONTEND_DIR = path.join(__dirname, '..', '..', '..', 'frontend');

function resolveStatic(rel) {
  const abs = path.resolve(FRONTEND_DIR, rel);
  if (abs !== FRONTEND_DIR && !abs.startsWith(FRONTEND_DIR + path.sep)) return null;
  return abs;
}

function handleStatic(req, res, { url }) {
  const p = url.pathname;
  if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
  let rel;
  try {
    rel = decodeURIComponent(p === '/' ? 'index.html' : p.slice(1));
  } catch (e) {
    return send(res, 400, 'Bad request', 'text/plain');
  }
  const abs = resolveStatic(rel);
  if (!abs) return send(res, 403, 'Forbidden', 'text/plain');
  fs.stat(abs, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found', 'text/plain');
    fs.readFile(abs, (err2, data) => {
      if (err2) return send(res, 500, 'Read failed', 'text/plain');
      const type = STATIC_TYPES[path.extname(abs).toLowerCase()] || 'application/octet-stream';
      send(res, 200, data, type);
    });
  });
}

module.exports = { handleStatic, FRONTEND_DIR };
