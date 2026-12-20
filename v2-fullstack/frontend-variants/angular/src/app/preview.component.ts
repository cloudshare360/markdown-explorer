import { Component, Input, OnChanges, SimpleChanges, AfterViewInit, ElementRef } from '@angular/core';

declare const marked: any;
declare const mermaid: any;
declare const drawio: any;
declare const hljs: any;

const IMG_RE = /\.(png|jpe?g|gif|svg|bmp|webp|ico|avif)$/i;
const MD_RE = /\.(md|markdown|mdown)$/i;

const BINARY_EXT: Record<string, number | null> = {
  pdf: 1, doc: 1, docx: 1, xlsx: 1, pptx: 1, xls: 1, ppt: 1, zip: 1, tar: 1, gz: 1, tgz: 1,
  bz2: 1, xz: 1, '7z': 1, rar: 1, jar: 1, war: 1, dmg: 1, iso: 1, exe: 1, dll: 1, so: 1,
  dylib: 1, bin: 1, o: 1, a: 1, class: 1, png: 1, jpg: 1, jpeg: 1, gif: 1, svg: 1, bmp: 1,
  webp: 1, ico: 1, tif: 1, tiff: 1, psd: 1, mp3: 1, mp4: 1, mov: 1, avi: 1, wav: 1, ttf: 1,
  otf: 1, woff: 1, woff2: 1, eot: 1, sqlite: 1, pkg: 1, img: 1, msi: 1, deb: 1, rpm: 1,
  apk: 1, vmdk: 1, vdi: 1, ova: 1, qcow2: 1, wasm: 1, pyc: 1, epub: 1, mobi: 1
};

function extOf(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name || '');
  return m ? m[1].toLowerCase() : '';
}

function isMarkdown(p: string): boolean { return MD_RE.test(p || ''); }
function isImage(p: string): boolean { return IMG_RE.test(p || ''); }
function isBinaryExt(p: string): boolean { return Boolean(BINARY_EXT[extOf(p)]); }

function escapeHtml(s: string): string {
  const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
  return s.replace(/[&<>]/g, c => map[c]);
}

const API_BASE = (typeof window !== 'undefined' && (window as any).API_BASE) || 'http://localhost:8088';
function rawUrl(path: string): string {
  return API_BASE + '/api/raw?path=' + encodeURIComponent(path);
}

@Component({
  selector: 'app-preview',
  template: `
    <article id="preview" class="markdown-body">
      <div *ngIf="isBinaryFile" class="binary-note">Binary file \u2014 read-only (not editable)</div>
      <img *ngIf="isImageFile && current" class="image-preview" [src]="rawUrl(current)" [alt]="current" />
      <div *ngIf="!current && !isImageFile && !isBinaryFile" class="empty-note">Select a file to preview</div>
    </article>
  `,
  styles: []
})
export class PreviewComponent implements OnChanges, AfterViewInit {
  @Input() current: string = '';
  @Input() content: string = '';
  @Input() chunkedFile: any = null;
  @Input() binaryFile: string | null = null;
  @Input() isImageFile: boolean = false;
  @Input() isBinaryFile: boolean = false;

  private drawioDone: boolean = false;

  constructor(private elRef: ElementRef) {}

  ngAfterViewInit(): void {
    // mermaid global initialization
    if (typeof mermaid !== 'undefined') {
      mermaid.initialize({ startOnLoad: false });
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['current'] || changes['content'] || changes['chunkedFile'] ||
        changes['isImageFile'] || changes['isBinaryFile']) {
      this.render();
    }
  }

  private render(): void {
    const el = document.getElementById('preview');
    if (!el) return;
    if (!this.current) {
      el.innerHTML = '<div class="empty-note">Select a file to preview</div>';
      return;
    }
    if (this.isBinaryFile) {
      el.innerHTML = '<div class="binary-note">Binary file \u2014 read-only (not editable)</div>';
      return;
    }
    if (this.isImageFile) {
      el.innerHTML = `<img class="image-preview" src="${rawUrl(this.current)}" alt="${this.current}" />`;
      return;
    }
    if (this.chunkedFile) {
      el.textContent = this.content;
      return;
    }

    el.innerHTML = '';
    const md = marked.parse(this.content || '');
    const tmp = document.createElement('div');
    tmp.innerHTML = md;

    // mermaid
    tmp.querySelectorAll('pre code.language-mermaid').forEach((block: HTMLElement) => {
      const div = document.createElement('div');
      div.className = 'mermaid';
      div.textContent = block.textContent;
      const parent = block.parentNode;
      if (parent) parent.replaceChild(div, block);
    });

    // draw.io
    tmp.querySelectorAll('pre code.language-drawio, pre code.language-drawio-svg').forEach((block: HTMLElement) => {
      const div = document.createElement('div');
      div.className = 'mxgraph';
      div.textContent = block.textContent;
      const parent = block.parentNode;
      if (parent) parent.replaceChild(div, block);
    });

    el.appendChild(tmp);

    // mermaid render
    (async () => {
      try {
        if (typeof mermaid !== 'undefined') {
          mermaid.initialize({ startOnLoad: false });
          await mermaid.run();
        }
      } catch (e) { console.error('mermaid render failed', e); }
    })();

    // draw.io render
    if (typeof drawio !== 'undefined' && drawio.GraphViewer && !this.drawioDone) {
      this.drawioDone = true;
      try { drawio.GraphViewer.processElements(tmp.querySelectorAll('.mxgraph')); } catch (e) {}
    }

    // hljs (skip for chunked)
    if (!this.chunkedFile && typeof hljs !== 'undefined') {
      tmp.querySelectorAll('pre code').forEach((block: HTMLElement) => {
        if (!block.classList.contains('language-mermaid') &&
            !block.classList.contains('language-drawio') &&
            !block.classList.contains('language-drawio-svg')) {
          try { hljs.highlightElement(block); } catch (e) {}
        }
      });
    }
  }

  get rawUrl(): (p: string) => string { return rawUrl; }
}
