import { Component, OnInit, ElementRef, AfterViewInit } from '@angular/core';
import { ApiService } from './api.service';
import { StateService, AppState } from './state.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  template: `
    <header>
      <span class="title">📁 Markdown Explorer (Angular)</span>
      <button id="btn-up" title="Go up one level" (click)="onUp()">&#8592;</button>
      <app-address-bar
        [current]="current"
        [rootPath]="rootPath"
        (go)="onGo($event)">
      </app-address-bar>
      <div id="crumb-nav"></div>
      <span class="status" id="status">{{ status }}</span>
      <button id="save" title="Save (Ctrl/Cmd+S)" (click)="saveFile()">&#128190; Save</button>
    </header>
    <main>
      <nav id="tree">
        <div class="root-label">
          <span class="icon">{{ rootExpanded ? '📂' : '📁' }}</span>
          <span>{{ rootName }}</span>
        </div>
        <app-tree-item *ngFor="let child of rootChildren"
          [item]="child"
          [loaded]="loaded"
          [loadedDirs]="loadedDirs"
          [current]="current"
          (fileOpen)="onFileOpen($event)"
          (dirOpen)="onDirOpen($event)"
          (loadedChange)="onLoadedChange($event)">
        </app-tree-item>
      </nav>
      <app-splitter id="split-left" [initialWidth]="treeWidth" (drag)="onTreeDrag($event)"></app-splitter>
      <section id="mid">
        <div id="toolbar">
          <button *ngFor="let cmd of toolbarCmds" [attr.data-cmd]="cmd" [title]="cmd"
            (click)="onToolbarCmd(cmd)" class="toolbar-btn">{{ cmdLabel(cmd) }}</button>
          <span class="sep"></span>
        </div>
        <app-editor
          [value]="editorValue"
          [readOnly]="isBinaryFile"
          [dirty]="dirty"
          (change)="onEditorChange($event)"
          (save)="saveFile()">
        </app-editor>
      </section>
      <app-splitter id="split-right" [initialWidth]="rightWidth" (drag)="onRightDrag($event)"></app-splitter>
      <section id="right">
        <app-preview
          [current]="current"
          [content]="content"
          [chunkedFile]="chunkedFile"
          [binaryFile]="binaryFile"
          [isImageFile]="isImageFile"
          [isBinaryFile]="isBinaryFile">
        </app-preview>
      </section>
    </main>
  `,
  styles: []
})
export class AppComponent implements OnInit, AfterViewInit {
  title = 'markdown-explorer';

  current: string | null = null;
  dirty: boolean = false;
  chunkedFile: any = null;
  binaryFile: string | null = null;
  loaded: Record<string, any[]> = {};
  loadedDirs: Record<string, boolean> = {};
  curPath: string = '';
  rootPath: string = '';
  treeBase: string = '';
  content: string = '';
  editorValue: string = '';
  status: string = '';
  treeWidth: number = 280;
  rightWidth: number = 1014;

  private stateSub: Subscription | null = null;
  private renderTimer: any = null;

  readonly toolbarCmds = [
    'undo', 'bold', 'italic', 'strike', 'code',
    'h1', 'h2', 'h3',
    'ul', 'ol', 'quote', 'codeblock', 'link', 'image', 'table', 'hr'
  ];

  constructor(private api: ApiService, private stateService: StateService, private elRef: ElementRef) {}

  get rootExpanded(): boolean { return !!this.loadedDirs[this.rootPath || '']; }
  get rootName(): string { return this.rootPath || '/'; }
  get rootChildren(): any[] { return this.loaded[this.rootPath || ''] || []; }
  get isImageFile(): boolean { return Boolean(this.current && /\.(png|jpe?g|gif|svg|bmp|webp|ico|avif)$/i.test(this.current)); }
  get isBinaryFile(): boolean { return Boolean(this.binaryFile || (this.current && this.isBinaryExt(this.current))); }

  private isBinaryExt(p: string): boolean {
    const BINARY_EXT: Record<string, number | null> = {
      pdf: 1, doc: 1, docx: 1, xlsx: 1, pptx: 1, xls: 1, ppt: 1, zip: 1, tar: 1, gz: 1, tgz: 1,
      bz2: 1, xz: 1, '7z': 1, rar: 1, jar: 1, war: 1, dmg: 1, iso: 1, exe: 1, dll: 1, so: 1,
      dylib: 1, bin: 1, o: 1, a: 1, class: 1, png: 1, jpg: 1, jpeg: 1, gif: 1, svg: 1, bmp: 1,
      webp: 1, ico: 1, tif: 1, tiff: 1, psd: 1, mp3: 1, mp4: 1, mov: 1, avi: 1, wav: 1, ttf: 1,
      otf: 1, woff: 1, woff2: 1, eot: 1, sqlite: 1, pkg: 1, img: 1, msi: 1, deb: 1, rpm: 1,
      apk: 1, vmdk: 1, vdi: 1, ova: 1, qcow2: 1, wasm: 1, pyc: 1, epub: 1, mobi: 1
    };
    const m = /\.([a-z0-9]+)$/i.exec(p || '');
    return Boolean(BINARY_EXT[m ? m[1].toLowerCase() : '']);
  }

  ngOnInit(): void {
    this.stateSub = this.stateService.state$.subscribe((s: AppState) => {
      this.current = s.current;
      this.dirty = s.dirty;
      this.chunkedFile = s.chunkedFile;
      this.binaryFile = s.binaryFile;
      this.loadedDirs = s.loadedDirs;
      this.curPath = s.curPath;
      this.rootPath = s.rootPath;
      this.treeBase = s.treeBase;
      this.content = s.content;
      this.editorValue = s.editorValue;
      this.status = s.status;
    });

    this.api.loadState().subscribe({
      next: (saved: any) => {
        if (saved.file) {
          this.stateService.set({ current: saved.file });
          this.openFile(saved.file);
        }
        if (saved.expanded) {
          const ld: Record<string, boolean> = {};
          saved.expanded.forEach((p: string) => { if (p) ld[p] = true; });
          this.stateService.set({ loadedDirs: ld });
        }
        this.api.fetchTree('').subscribe({
          next: (data: any) => {
            this.loaded = { ...this.loaded, '': data.children };
            this.loadedDirs = { ...this.loadedDirs, '': true };
            this.stateService.set({ loaded: this.loaded, loadedDirs: this.loadedDirs });
          }
        });
        if (saved.treeWidth) this.treeWidth = saved.treeWidth;
        if (saved.rightWidth) this.rightWidth = saved.rightWidth;
      }
    });
  }

  ngAfterViewInit(): void {
    const el = this.elRef.nativeElement.querySelector('#tree');
    if (el) {
      el.style.width = this.treeWidth + 'px';
    }
    const rightEl = this.elRef.nativeElement.querySelector('#right');
    if (rightEl) {
      rightEl.style.width = this.rightWidth + 'px';
    }
  }

  private saveUiState(): void {
    this.api.saveState({
      file: this.current,
      expanded: Object.keys(this.loadedDirs),
      treeWidth: this.treeWidth,
      rightWidth: this.rightWidth
    }).subscribe();
  }

  onFileOpen(path: string): void {
    if (this.dirty && !confirm('Discard unsaved changes?')) return;
    this.openFile(path);
  }

  openFile(path: string): void {
    this.stateService.set({ binaryFile: null, chunkedFile: null });
    this.api.fetchFile(path).subscribe({
      next: (data: any) => {
        this.stateService.set({ current: data.path || path });
        const dir = data.path ? data.path.split('/').slice(0, -1).join('/') : '';
        this.stateService.set({ curPath: dir });
        if (data.error && data.binary) {
          this.stateService.set({ binaryFile: data.path || path, content: '', editorValue: '', dirty: false });
          this.saveUiState();
          return;
        }
        if (data.error && data.error === 'File too large') {
          const cf = { path: data.path || path, nextOffset: 0, size: data.size, eof: false, loading: false };
          this.stateService.set({ chunkedFile: cf });
          this.api.fetchChunk(data.path || path, 0, 65536).subscribe({
            next: (first: any) => {
              this.stateService.set({
                chunkedFile: { ...cf, nextOffset: first.nextOffset, size: first.size, eof: first.eof, loading: false },
                content: first.content || '',
                editorValue: first.content || '',
                dirty: false
              });
              this.saveUiState();
            }
          });
          return;
        }
        this.stateService.set({ content: data.content || '', editorValue: data.content || '', dirty: false });
        this.saveUiState();
      },
      error: () => alert('Failed to open ' + path)
    });
  }

  onDirOpen(path: string, children?: any[]): void {
    this.stateService.set({ curPath: path });
    if (children) {
      this.loaded = { ...this.loaded, [path]: children };
      this.stateService.set({ loaded: this.loaded });
    }
    this.saveUiState();
  }

  onLoadedChange(data: { path: string; children: any[] }): void {
    this.loaded = { ...this.loaded, [data.path]: data.children };
    this.stateService.set({ loaded: this.loaded });
    this.saveUiState();
  }

  onGo(path: string): void {
    this.openFile(path);
  }

  onUp(): void {
    const idx = this.curPath.lastIndexOf('/');
    if (idx <= 0) this.onDirOpen('');
    else this.onDirOpen(this.curPath.slice(0, idx));
  }

  onEditorChange(val: string): void {
    this.stateService.set({ editorValue: val, content: val, dirty: true, status: 'Editing (unsaved)' });
    if (this.renderTimer) clearTimeout(this.renderTimer);
    this.renderTimer = setTimeout(() => {
      // preview re-renders via content state binding
    }, 150);
  }

  saveFile(): void {
    if (!this.current) return;
    this.api.putFile(this.current, this.editorValue).subscribe({
      next: () => {
        this.stateService.set({ dirty: false, status: 'Saved ' + new Date().toLocaleTimeString() });
        this.saveUiState();
      },
      error: () => alert('Failed to save ' + this.current)
    });
  }

  onTreeDrag(width: number): void {
    this.treeWidth = width;
    const el = this.elRef.nativeElement.querySelector('#tree');
    if (el) el.style.width = width + 'px';
    this.saveUiState();
  }

  onRightDrag(width: number): void {
    this.rightWidth = width;
    const el = this.elRef.nativeElement.querySelector('#right');
    if (el) el.style.width = width + 'px';
    this.saveUiState();
  }

  onToolbarCmd(cmd: string): void {
    const sel = window.getSelection() ? window.getSelection()!.toString() : '';
    const snippet = this.insertMarkdown(cmd, sel);
    const el = document.getElementById('editor') as HTMLTextAreaElement;
    if (el && typeof el.setRangeText === 'function') {
      const start = el.selectionStart, end = el.selectionEnd;
      el.setRangeText(snippet, start, end, 'end');
      el.focus();
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    this.stateService.set({ dirty: true, status: 'Editing (unsaved)' });
  }

  private insertMarkdown(cmd: string, sel: string): string {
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
      case 'codeblock': return '\'\'\'\n' + sel + '\n\'\'\'';
      case 'link': return '[' + sel + '](url)';
      case 'image': return '![' + sel + '](url)';
      case 'table': return '| col1 | col2 |\n| --- | --- |\n| ' + sel + '|';
      case 'hr': return '---';
      case 'undo': return sel;
      default: return sel;
    }
  }

  cmdLabel(cmd: string): string {
    const labels: Record<string, string> = {
      'undo': '\u21BA', 'bold': 'B', 'italic': 'I', 'strike': 'S', 'code': '<>',
      'h1': 'H1', 'h2': 'H2', 'h3': 'H3', 'ul': '\u2022 List', 'ol': '1. List',
      'quote': '\u300E', 'codeblock': 'Code block', 'link': '\u2709', 'image': '\u2709\uFE0F',
      'table': 'Table', 'hr': '\u2500\u2500\u2500'
    };
    return labels[cmd] || cmd;
  }
}
