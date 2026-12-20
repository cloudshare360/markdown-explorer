import { state } from '../common/state.js';
import { fetchTree } from '../common/api.js';
import { el } from '../common/utils.js';
import { FOLDER_CLOSED, FILE_ICON } from '../common/constants.js';
import { openFile } from './files.js';

let loadedDirs: Record<string, boolean> = {};

export function markActive(path: string): void {
  const tree = document.getElementById('tree');
  if (!tree) return;
  for (const f of tree.querySelectorAll('.file')) {
    f.classList.remove('active');
    if (f.getAttribute('data-path') === path) f.classList.add('active');
  }
}

export function openDir(rel: string): void {
  const tree = document.getElementById('tree');
  if (!tree) return;
  state.curPath = rel;
  state.treeBase = rel;
  renderTree(tree, rel);
}

export function renderTree(container: HTMLElement, rel: string): void {
  container.innerHTML = '';
  const rootLabel = el('div', { 'class': 'root-label' });
  rootLabel.appendChild(el('span', { 'class': 'icon' }, '\uD83D\uDCC2'));
  rootLabel.appendChild(el('span', { 'class': 'name', 'title': state.rootPath || '/' }, state.rootPath || '/'));
  container.appendChild(rootLabel);

  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.setAttribute('title', rel || state.rootPath || '/');
  summary.appendChild(el('span', { 'class': 'icon' }, FOLDER_CLOSED));
  summary.appendChild(el('span', { 'class': 'name' }, rel || state.rootPath || '/'));
  details.appendChild(summary);
  const indent = el('div', { 'class': 'indent' });
  details.appendChild(indent);
  container.appendChild(details);

  summary.addEventListener('click', async (e) => {
    e.stopPropagation();
    const isOpen = (details as HTMLDetailsElement).open;
    if (!isOpen && !loadedDirs[rel]) {
      try {
        const data = await fetchTree(rel);
        loadedDirs[rel] = true;
        for (const child of data.children || []) {
          const row = el('div', { 'class': 'file', 'data-path': child.path });
          row.appendChild(el('span', { 'class': 'icon' }, child.type === 'dir' ? FOLDER_CLOSED : FILE_ICON));
          row.appendChild(el('span', { 'class': 'name', 'title': child.path }, child.name));
          if (child.type === 'dir') {
            row.classList.add('dir-row');
            row.addEventListener('click', () => openDir(child.path));
          } else {
            row.addEventListener('click', () => openFile(child.path));
          }
          indent.appendChild(row);
        }
      } catch (err) {
        const errRow = el('div', { 'class': 'loading' }, 'Failed to load: ' + String(err));
        indent.appendChild(errRow);
      }
    }
  });
}

export function initTree(rootPath: string): void {
  state.rootPath = rootPath;
  const tree = document.getElementById('tree');
  if (!tree) return;
  state.curPath = '';
  state.treeBase = '';
  renderTree(tree, '');
}
