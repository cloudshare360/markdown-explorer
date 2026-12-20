const fs = require('fs');
const { IGNORE_DIRS } = require('./constants');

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

module.exports = { ignored, buildTree };
