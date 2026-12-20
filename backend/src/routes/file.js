const fs = require('fs');
const path = require('path');
const { MAX_READ, MAX_WRITE, PROBE_BYTES } = require('../lib/constants');
const { safePath } = require('../lib/paths');
const { isBinaryBuffer, readRange, utf8SafeLength } = require('../lib/content');
const { json } = require('../lib/respond');

function handleFile(req, res, { root, url }) {
  const rel = url.searchParams.get('path');
  const abs = safePath(root, rel);
  if (!abs) return json(res, 403, { error: 'Forbidden path' });

  if (req.method === 'GET') {
    fs.stat(abs, (err, st) => {
      if (err || !st.isFile()) return json(res, 404, { error: 'Not found' });
      const relOut = path.relative(root, abs);
      readRange(abs, 0, PROBE_BYTES, (perr, probe) => {
        if (perr) return json(res, 500, { error: String(perr) });
        if (isBinaryBuffer(probe)) return json(res, 415, { error: 'Binary file not editable', binary: true });
        if (url.searchParams.get('offset') != null || url.searchParams.get('limit') != null) {
          const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);
          const limit = Math.min(1024 * 1024, Math.max(1, parseInt(url.searchParams.get('limit') || '65536', 10) || 65536));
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

module.exports = { handleFile };
