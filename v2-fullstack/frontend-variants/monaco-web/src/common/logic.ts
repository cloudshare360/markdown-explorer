export function extOf(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name || '');
  return m ? m[1].toLowerCase() : '';
}

export function isMarkdown(p: string): boolean {
  return /\.(md|markdown|mdown)$/i.test(p || '');
}

export function isImage(p: string): boolean {
  return /\.(png|jpe?g|gif|svg|bmp|webp|ico|avif)$/i.test(p || '');
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>]/g, function (c: string) {
    if (c === '&') return '&amp;';
    if (c === '<') return '&lt;';
    return '&gt;';
  });
}

export function normalizeRel(p: string): string {
  const parts = (p || '').split('/');
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i] || parts[i] === '.') continue;
    if (parts[i] === '..') { if (out.length) out.pop(); continue; }
    out.push(parts[i]);
  }
  return out.join('/');
}

export function formatSize(n: number): string {
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}

export function displayPathFor(rel: string, rootPath: string): string {
  const base = (rootPath || '').replace(/\/+$/, '');
  return rel ? base + '/' + rel : (base || '/');
}
