import { dom, state } from './state.js';
import { normalizeRel } from './logic.js';
import { el, displayPath } from './utils.js';
import { openDir } from './tree.js';

export function resizePathInput() {
  const len = (dom.pathInput.value || '').length;
  dom.pathInput.style.width = Math.max(36, Math.min(len + 10, 200)) + 'ch';
  dom.pathInput.style.height = 'auto';
  if (dom.pathInput.scrollHeight) dom.pathInput.style.height = dom.pathInput.scrollHeight + 'px';
}

export function setPathInputValue(val) {
  dom.pathInput.value = val;
  dom.pathInput.title = val;
  resizePathInput();
}

export function setCurrentDir(path) {
  state.curPath = normalizeRel(path || '');
  renderCrumb(state.curPath);
  const disp = displayPath(state.curPath);
  if (dom.pathInput.value !== disp) setPathInputValue(disp);
}

export function renderCrumb(p) {
  dom.crumbNav.innerHTML = '';
  const rootSeg = el('span', { 'class': 'crumb-seg', title: state.rootPath || '/' }, 'Root');
  rootSeg.onclick = function () { openDir(''); };
  dom.crumbNav.appendChild(rootSeg);
  if (!p || p === '/') return;
  const parts = p.split('/');
  let acc = '';
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    acc = acc ? acc + '/' + parts[i] : parts[i];
    const arrow = el('span', { 'class': 'crumb-arrow' }, '/');
    dom.crumbNav.appendChild(arrow);
    const last = (i === parts.length - 1);
    const seg = el('span', { 'class': last ? 'crumb-seg active' : 'crumb-seg', title: acc }, parts[i]);
    seg.onclick = (function (p2) { return function () { openDir(p2); }; })(acc);
    dom.crumbNav.appendChild(seg);
  }
}
