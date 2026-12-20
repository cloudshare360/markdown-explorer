import { dom, state } from './state.js';

export function loadState() {
  return fetch('/api/state').then(r => r.json()).catch(() => ({ file: null, expanded: [] }));
}

export function saveUiState() {
  const expanded = [];
  const detailsEls = dom.tree.querySelectorAll('details');
  for (let i = 0; i < detailsEls.length; i++) {
    if (detailsEls[i].hasAttribute('open')) expanded.push(detailsEls[i].querySelector('summary').title);
  }
  const payload = { file: state.current, expanded };
  if (typeof dom.tree.getBoundingClientRect === 'function') payload.treeWidth = Math.round(dom.tree.getBoundingClientRect().width);
  if (dom.rightPane && typeof dom.rightPane.getBoundingClientRect === 'function') payload.rightWidth = Math.round(dom.rightPane.getBoundingClientRect().width);
  fetch('/api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).catch(() => {});
}
