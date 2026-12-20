const fs = require('fs');
const path = require('path');
const { MAX_RAW, RAW_TYPES } = require('../lib/constants');
const { safePath } = require('../lib/paths');
const { json, send } = require('../lib/respond');

function handleRaw(req, res, { root, url }) {
  const rel = url.searchParams.get('path');
  const abs = safePath(root, rel);
  if (!abs) return json(res, 403, { error: 'Forbidden path' });
  fs.stat(abs, (err, st) => {
    if (err || !st.isFile()) return json(res, 404, { error: 'Not found' });
    if (st.size > MAX_RAW) return json(res, 413, { error: 'File too large' });
    fs.readFile(abs, (err2, data) => {
      if (err2) return json(res, 500, { error: String(err2) });
      send(res, 200, data, RAW_TYPES[path.extname(abs).toLowerCase()] || 'application/octet-stream');
    });
  });
}

module.exports = { handleRaw };
