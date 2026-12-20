const fs = require('fs');
const path = require('path');
const { safePath } = require('../lib/paths');
const { buildTree } = require('../lib/tree');
const { json } = require('../lib/respond');

function handleTree(req, res, { root, url }) {
  const rel = url.searchParams.get('path') || '';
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
}

module.exports = { handleTree };
