import { dom, state } from './state.js';
import { EXT_LANG, BINARY_EXT } from './config.js';
import { extOf, isMarkdown, isImage, escapeHtml } from './logic.js';
import { el } from './utils.js';
import { rawUrl } from './api.js';

export function renderImage(path) {
  dom.preview.innerHTML = '';
  const img = el('img', { 'class': 'image-preview', src: rawUrl(path), alt: path });
  dom.preview.appendChild(img);
}

export function render() {
  const content = dom.editor.value;
  if (isImage(state.current)) {
    renderImage(state.current);
    return;
  }
  if (state.binaryFile) {
    dom.preview.innerHTML = '<div class="note">Binary file \u2014 not supported for preview.</div>';
    return;
  }
  if (isMarkdown(state.current)) {
    dom.preview.innerHTML = marked.parse(content);
    handleMermaid();
  } else if (extOf(state.current) === 'drawio') {
  } else if (BINARY_EXT[extOf(state.current)]) {
    dom.preview.innerHTML = '<div class="note">Binary file not supported for preview.</div>';
  } else {
    const lang = EXT_LANG[extOf(state.current)] || '';
    dom.preview.innerHTML = '<pre><code class="' + (lang ? 'language-' + lang : '') + '">' + escapeHtml(content) + '</code></pre>';
    if (!state.chunkedFile) {
      const blocks = dom.preview.querySelectorAll('pre code');
      for (let i = 0; i < blocks.length; i++) {
        try { hljs.highlightElement(blocks[i]); } catch (e) {}
      }
    }
  }
}

export function handleMermaid() {
  const blocks = dom.preview.querySelectorAll('pre code.language-mermaid');
  blocks.forEach(function (b) {
    const pre = b.closest('pre');
    if (!pre) return;
    const div = el('div', { 'class': 'mermaid' });
    div.textContent = b.textContent;
    pre.parentNode.replaceChild(div, pre);
  });
  try { mermaid.run(); } catch (e) {}
}
