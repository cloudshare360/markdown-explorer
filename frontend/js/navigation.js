import { dom, state } from './state.js';
import { isImage, isMarkdown, normalizeRel } from './logic.js';
import { setStatus } from './utils.js';
import { fetchTree, fetchFile } from './api.js';
import { openDir } from './tree.js';
import { openFile, openImage } from './files.js';

export function fallbackToCurrent(badPath) {
  fetchTree(state.curPath).then(function (data) {
    const kids = (data && data.children) || [];
    let firstMd = null;
    for (let i = 0; i < kids.length; i++) {
      if (kids[i].type === 'file' && isMarkdown(kids[i].path)) { firstMd = kids[i].path; break; }
    }
    openDir(state.curPath);
    if (firstMd) openFile(firstMd).then(function () { setStatus('Not found: ' + badPath); });
    else setStatus('Not found: ' + badPath);
  }).catch(function () { openDir(state.curPath); setStatus('Not found: ' + badPath); });
}

export function goToPath() {
  const p = dom.pathInput.value.trim();
  if (!p) return;
  let rel;
  if (p.startsWith('/')) {
    const rp = (state.rootPath || '').replace(/\/+$/, '');
    if (p === rp || p === rp + '/' || p === '/') rel = '';
    else if (p.startsWith(rp + '/')) rel = p.slice(rp.length + 1);
    else { fallbackToCurrent(p); return; }
    rel = normalizeRel(rel);
  } else {
    rel = normalizeRel(state.curPath ? state.curPath + '/' + p : p);
  }
  fetchTree(rel).then(function (data) {
    if (data && data.children) {
      openDir(data.path || rel);
    } else if (isImage(rel)) {
      openImage(rel);
    } else {
      fetchFile(rel).then(function (data2) {
        if (data2.error) { fallbackToCurrent(p); return; }
        openFile(rel);
      }).catch(function () { fallbackToCurrent(p); });
    }
  }).catch(function () { fallbackToCurrent(p); });
}
