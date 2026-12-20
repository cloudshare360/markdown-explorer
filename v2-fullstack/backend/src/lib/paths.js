const path = require('path');

function safePath(root, rel) {
  if (!rel) return root;
  const abs = path.resolve(root, rel);
  const rootPrefix = root.endsWith(path.sep) ? root : root + path.sep;
  if (abs !== root && !abs.startsWith(rootPrefix)) return null;
  return abs;
}

module.exports = { safePath };
