import { dom, state } from './state.js';
import { displayPathFor } from './logic.js';

export function setStatus(t) {
  dom.statusEl.textContent = t;
}

export function el(tag, attrs, text) {
  const n = document.createElement(tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (text != null) n.textContent = text;
  return n;
}

export function displayPath(rel) {
  return displayPathFor(rel, state.rootPath);
}
