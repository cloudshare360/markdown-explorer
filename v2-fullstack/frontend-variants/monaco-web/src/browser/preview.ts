import { state } from '../common/state.js';
import { EXT_LANG, BINARY_EXT } from '../common/constants.js';
import { extOf, isMarkdown, isImage, escapeHtml } from '../common/logic.js';
import { el } from '../common/utils.js';
import { rawUrl } from '../common/api.js';

declare const marked: any;
declare const mermaid: any;
declare const GraphViewer: any;

export function renderImage(path: string): void {
  const preview = document.getElementById('preview');
  if (!preview) return;
  preview.innerHTML = '';
  const img = el('img', { 'class': 'image-preview', src: rawUrl(path), alt: path });
  preview.appendChild(img);
}

export function handleMermaid(): void {
  const preview = document.getElementById('preview');
  if (!preview) return;
  const blocks = preview.querySelectorAll('pre code.language-mermaid');
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i] as HTMLElement;
    const pre = b.closest('pre');
    if (!pre) continue;
    const parent = pre.parentNode;
    if (!parent) continue;
    const div = el('div', { 'class': 'mermaid' });
    div.textContent = b.textContent;
    parent.replaceChild(div, pre);
  }
  try { mermaid.initialize({ startOnLoad: false }); mermaid.run().catch(() => {}); } catch (e) {}
}

export function renderDrawio(path: string): void {
  const preview = document.getElementById('preview');
  if (!preview) return;
  preview.innerHTML = '<div class="note">Loading diagram\u2026</div>';
  fetch(rawUrl(path))
    .then(async (res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    })
    .then((xml) => {
      preview.innerHTML = '';
      const holder = el('div', { 'class': 'mxgraph', 'data-mxgraph': JSON.stringify({ xml: xml }) });
      preview.appendChild(holder);
      if (typeof GraphViewer === 'function') {
        try { GraphViewer.processElements(); } catch (e) {}
      } else {
        preview.innerHTML = '<div class="note">Diagram viewer failed to load.</div>';
      }
    })
    .catch((e) => {
      preview.innerHTML = '<div class="note">Failed to load diagram: ' + escapeHtml(String(e.message || e)) + '</div>';
    });
}

export function render(content: string, path: string): void {
  const preview = document.getElementById('preview');
  if (!preview) return;
  if (isImage(path)) {
    renderImage(path);
    return;
  }
  if (state.binaryFile) {
    preview.innerHTML = '<div class="note">Binary file \u2014 not supported for preview.</div>';
    return;
  }
  if (isMarkdown(path)) {
    preview.innerHTML = marked.parse(content);
    handleMermaid();
  } else if (extOf(path) === 'drawio') {
    renderDrawio(path);
  } else if (BINARY_EXT[extOf(path)]) {
    preview.innerHTML = '<div class="note">Binary file not supported for preview.</div>';
  } else {
    const lang = EXT_LANG[extOf(path)] || '';
    preview.innerHTML = '<pre><code class="' + (lang ? 'language-' + lang : '') + '">' + escapeHtml(content) + '</code></pre>';
    if (!state.chunkedFile) {
      const blocks = preview.querySelectorAll('pre code');
      for (let i = 0; i < blocks.length; i++) {
        try { (window as any).hljs.highlightElement(blocks[i]); } catch (e) {}
      }
    }
  }
}
