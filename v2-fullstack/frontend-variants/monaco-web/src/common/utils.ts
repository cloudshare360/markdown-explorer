export function setStatus(text: string): void {
  const el = document.getElementById('status');
  if (el) el.textContent = text;
}

export function setPathInputValue(value: string): void {
  const el = document.getElementById('path-input');
  if (el) (el as HTMLInputElement).value = value;
}

export function displayPath(rel: string, rootPath: string): string {
  const base = (rootPath || '').replace(/\/+$/, '');
  return rel ? base + '/' + rel : (base || '/');
}

export function el(tag: string, attrs: Record<string, string>, text?: string): HTMLElement {
  const n = document.createElement(tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (text != null) n.textContent = text;
  return n;
}
