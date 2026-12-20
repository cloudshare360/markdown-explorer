export function extOf(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name || '');
  return m ? m[1].toLowerCase() : '';
}

export function isMarkdown(p) {
  return /\.(md|markdown|mdown)$/i.test(p || '');
}

export function isImage(p) {
  return /\.(png|jpe?g|gif|svg|bmp|webp|ico|avif)$/i.test(p || '');
}

export function escapeHtml(s) {
  return s.replace(/[&<>]/g, function (c) {
    if (c === '&') return '&amp;';
    if (c === '<') return '&lt;';
    return '&gt;';
  });
}

export function normalizeRel(p) {
  const parts = (p || '').split('/');
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i] || parts[i] === '.') continue;
    if (parts[i] === '..') { if (out.length) out.pop(); continue; }
    out.push(parts[i]);
  }
  return out.join('/');
}

export function formatSize(n) {
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}

export function displayPathFor(rel, rootPath) {
  const base = (rootPath || '').replace(/\/+$/, '');
  return rel ? base + '/' + rel : (base || '/');
}

export function snippetFor(cmd, sel) {
  switch (cmd) {
    case 'bold': return '**' + sel + '**';
    case 'italic': return '*' + sel + '*';
    case 'strike': return '~~' + sel + '~~';
    case 'code': return '`' + sel + '`';
    case 'h1': return '# ' + sel;
    case 'h2': return '## ' + sel;
    case 'h3': return '### ' + sel;
    case 'ul': return '- ' + sel;
    case 'ol': return '1. ' + sel;
    case 'quote': return '> ' + sel;
    case 'codeblock': return '```\n' + sel + '\n```';
    case 'link': return '[' + sel + '](url)';
    case 'image': return '![' + sel + '](url)';
    case 'table': return '| col1 | col2 |\n| --- | --- |\n| ' + sel + ' |';
    case 'hr': return '---';
    case 'undo': return sel;
    default: return sel;
  }
}
