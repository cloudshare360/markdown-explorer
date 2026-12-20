import { dom, state } from './state.js';
import { FOLDER_CLOSED, FOLDER_OPEN, FILE_ICON, EXT_ICON, BINARY_EXT } from './config.js';
import { extOf, isMarkdown, isImage, normalizeRel } from './logic.js';
import { el, displayPath, setStatus } from './utils.js';
import { fetchTree } from './api.js';
import { setCurrentDir, setPathInputValue } from './address.js';
import { loadState } from './store.js';
import { openFile } from './files.js';
import { setRightPaneWidth } from './splitters.js';

export function markActive(path) {
  const actives = dom.tree.querySelectorAll('.file.active');
  for (let i = 0; i < actives.length; i++) actives[i].classList.remove('active');
  const node = dom.tree.querySelector('.file[data-path="' + CSS.escape(path) + '"]');
  if (node) node.classList.add('active');
}

export function buildTreeRoot(basePath, children) {
  state.treeBase = basePath;
  state.loadedDirs = {};
  dom.tree.innerHTML = '';
  const rootLabel = el('div', { 'class': 'root-label' });
  rootLabel.appendChild(el('span', {}, FOLDER_OPEN));
  rootLabel.appendChild(el('span', {}, displayPath(basePath)));
  dom.tree.appendChild(rootLabel);
  renderDirNodes(dom.tree, children);
}

export function expandDir(path, detailsEl, iconEl, indentEl) {
  if (state.loadedDirs[path]) return;
  state.loadedDirs[path] = true;
  if (iconEl) iconEl.textContent = FOLDER_OPEN;
  if (indentEl) indentEl.innerHTML = '';
  const loading = el('div', { 'class': 'loading' }, 'loading\u2026');
  indentEl.appendChild(loading);
  fetchTree(path).then(function (data) {
    loading.remove();
    renderDirNodes(indentEl, data.children || []);
  }).catch(function () {
    loading.textContent = 'failed to load';
  });
}

export function renderDirNodes(container, children) {
  children.forEach(function (node) {
    if (node.type === 'dir') {
      const d = el('details');
      const s = el('summary', { title: node.path });
      const icon = el('span', { 'class': 'icon' }, FOLDER_CLOSED);
      const name = el('span', { 'class': 'name', title: displayPath(node.path) }, node.name);
      s.appendChild(icon);
      s.appendChild(name);
      d.appendChild(s);
      const indent = el('div', { 'class': 'indent' });
      d.appendChild(indent);
      d.addEventListener('toggle', function () {
        if (d.hasAttribute('open')) {
          icon.textContent = FOLDER_OPEN;
          if (!state.loadedDirs[node.path]) expandDir(node.path, d, icon, indent);
        } else {
          icon.textContent = FOLDER_CLOSED;
          state.loadedDirs[node.path] = false;
        }
      });
      s.addEventListener('click', function () {
        setCurrentDir(node.path);
      });
      container.appendChild(d);
    } else {
      const f = el('div', { 'class': 'file', 'data-path': node.path, 'title': displayPath(node.path) });
      const ficon = el('span', { 'class': 'icon' }, EXT_ICON[extOf(node.name)] || FILE_ICON);
      const fname = el('span', { 'class': 'name', title: displayPath(node.path) }, node.name);
      f.appendChild(ficon);
      f.appendChild(fname);
      f.addEventListener('click', function () { openFile(node.path); });
      container.appendChild(f);
    }
  });
}

export function openDir(path) {
  path = normalizeRel(path || '');
  setCurrentDir(path);
  if (path === '') {
    fetchTree('').then(function (data) {
      if (data && data.children) buildTreeRoot('', data.children || []);
    }).catch(function () {});
    return;
  }
  let found = false;
  const detailsEls = dom.tree.querySelectorAll('details');
  for (let i = 0; i < detailsEls.length; i++) {
    const d = detailsEls[i];
    const s = d.querySelector('summary');
    if (s && s.title === path) {
      found = true;
      const iconEl = s.querySelector('.icon');
      const indentEl = d.querySelector('.indent');
      if (!d.hasAttribute('open')) {
        d.setAttribute('open', '');
        expandDir(path, d, iconEl, indentEl);
      } else if (!state.loadedDirs[path]) {
        expandDir(path, d, iconEl, indentEl);
      }
      s.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'start' });
      break;
    }
  }
  if (!found) {
    fetchTree(path).then(function (data) {
      if (data && data.children) buildTreeRoot(path, data.children || []);
      else setStatus('Not a folder: ' + path);
    }).catch(function () {});
  }
}

export function initTree() {
  fetchTree('').then(function (data) {
    state.rootPath = data.root || '';
    buildTreeRoot('', data.children || []);
    setCurrentDir('');
    return loadState().then(function (st) {
      st = st || {};
      if (st.treeWidth) dom.tree.style.width = Math.max(120, Math.round(st.treeWidth)) + 'px';
      if (st.rightWidth) setRightPaneWidth(Math.max(120, Math.round(st.rightWidth)));
      if (st.expanded && st.expanded.length) {
        for (let i = 0; i < st.expanded.length; i++) {
          const p = st.expanded[i];
          const detailsEls = dom.tree.querySelectorAll('details');
          for (let j = 0; j < detailsEls.length; j++) {
            const s2 = detailsEls[j].querySelector('summary');
            if (s2 && s2.title === p) {
              detailsEls[j].setAttribute('open', '');
              expandDir(p, detailsEls[j], s2.querySelector('.icon'), detailsEls[j].querySelector('.indent'));
            }
          }
        }
      }
      if (st.file) {
        openFile(st.file);
      } else {
        const files = dom.tree.querySelectorAll('.file');
        let pick = null;
        for (let fi = 0; fi < files.length; fi++) {
          const fp = files[fi].getAttribute('data-path');
          if (isImage(fp) || BINARY_EXT[extOf(fp)]) continue;
          if (isMarkdown(fp)) { pick = fp; break; }
          if (!pick) pick = fp;
        }
        if (pick) openFile(pick);
      }
    });
  }).catch(function () { setStatus('Failed to load tree'); });
}
