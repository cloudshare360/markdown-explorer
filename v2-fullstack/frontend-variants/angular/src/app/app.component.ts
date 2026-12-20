import { Component, OnInit, ElementRef, AfterViewInit } from '@angular/core';
import { ApiService } from './core/services/api.service';
import { StateService, AppState } from './core/services/state.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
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
  displayPath: string = '';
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
  get isImageFile(): boolean { return Boolean(this.current && this.isImage(this.current)); }

  private isImage(p: string): boolean {
    return /\.(png|jpe?g|gif|svg|bmp|webp|ico|avif)$/i.test(p || '');
  }

  private isMarkdown(p: string): boolean {
    return /\.(md|markdown|mdown)$/i.test(p || '');
  }
  get isBinaryFile(): boolean { return this.binaryFile != null; }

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
      this.displayPath = s.displayPath || '';
      this.curPath = s.curPath || '';
    });

    this.api.loadState().subscribe({
      next: (saved: any) => {
        if (saved.expanded) {
          const ld: Record<string, boolean> = {};
          saved.expanded.forEach((p: string) => { if (p) ld[p] = true; });
          this.stateService.set({ loadedDirs: ld });
        }
        if (saved.treeWidth) this.treeWidth = saved.treeWidth;
        if (saved.rightWidth) this.rightWidth = saved.rightWidth;
        this.api.fetchTree('').subscribe({
          next: (data: any) => {
            this.loaded = { ...this.loaded, '': data.children };
            this.loadedDirs = { ...this.loadedDirs, '': true };
            this.stateService.set({ loaded: this.loaded, loadedDirs: this.loadedDirs });
            if (saved.file) {
              this.stateService.set({ current: saved.file, displayPath: saved.file });
              this.openFile(saved.file);
            } else {
              let pick: string | null = null;
              for (const child of data.children || []) {
                if (child.type === 'file') {
                  if (this.isImage(child.path) || this.isBinaryExt(child.path)) continue;
                  if (this.isMarkdown(child.path)) { pick = child.path; break; }
                  if (!pick) pick = child.path;
                }
              }
              if (pick) {
                this.stateService.set({ current: pick, displayPath: pick });
                this.openFile(pick);
              }
            }
          }
        });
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

  openFile(path: string): Promise<void> {
    if (this.isImage(path)) {
      this.openImage(path);
      return Promise.resolve();
    }
    if (this.isBinaryExt(path)) {
      this.showBinaryMessage(path);
      return Promise.resolve();
    }
    if (this.dirty && !confirm('Discard unsaved changes?')) return Promise.resolve();
    this.stateService.set({ binaryFile: null, chunkedFile: null, displayPath: path });
    return new Promise<void>((resolve) => {
      this.api.fetchFile(path).subscribe({
        next: (data: any) => {
          this.stateService.set({ current: data.path || path });
          const dir = data.path ? data.path.split('/').slice(0, -1).join('/') : '';
          this.stateService.set({ curPath: dir });
          if (data.error && data.binary) {
            this.stateService.set({ binaryFile: data.path || path, content: '', editorValue: '', dirty: false, displayPath: path });
            this.saveUiState();
            resolve();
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
                  dirty: false,
                  displayPath: path
                });
                this.saveUiState();
                resolve();
              }
            });
            return;
          }
          this.stateService.set({ content: data.content || '', editorValue: data.content || '', dirty: false, displayPath: path });
          this.saveUiState();
          resolve();
        },
        error: () => { alert('Failed to open ' + path); resolve(); }
      });
    });
  }

  openImage(path: string): void {
    if (this.dirty && !confirm('Discard unsaved changes?')) return;
    this.stateService.set({
      current: path,
      binaryFile: null,
      chunkedFile: null,
      content: '',
      editorValue: '',
      dirty: false,
      status: 'Image preview',
      displayPath: path
    });
    const slash = path.lastIndexOf('/');
    this.stateService.set({ curPath: slash === -1 ? '' : path.slice(0, slash) });
    this.saveUiState();
  }

  showBinaryMessage(path: string): void {
    this.stateService.set({
      binaryFile: path,
      chunkedFile: null,
      current: path,
      content: '',
      editorValue: 'Binary file: ' + path + '\n\nThis binary file cannot be displayed as text in the editor.',
      dirty: false,
      status: 'Binary file (not editable)',
      displayPath: path
    });
    const slash = path.lastIndexOf('/');
    this.stateService.set({ curPath: slash === -1 ? '' : path.slice(0, slash) });
    this.saveUiState();
  }

  onNavigate(path: string): void {
    // clicking a folder summary navigates the address bar to that folder (does not load a file)
    this.stateService.set({ curPath: path, displayPath: path });
    this.saveUiState();
  }

  onDirOpen(path: string, children?: any[]): void {
    this.stateService.set({ curPath: path });
    if (children) {
      this.loaded = { ...this.loaded, [path]: children };
      this.stateService.set({ loaded: this.loaded });
    }
    if (!this.displayPath || this.displayPath === this.curPath) {
      this.stateService.set({ displayPath: path });
    }
    this.saveUiState();
  }

  onLoadedChange(data: { path: string; children: any[] }): void {
    this.loaded = { ...this.loaded, [data.path]: data.children };
    this.stateService.set({ loaded: this.loaded });
    this.saveUiState();
  }

  onGo(path: string): void {
    const p = (path || '').trim();
    if (!p) return;
    let rel: string;
    const rp = (this.rootPath || '').replace(/\/+$/, '');
    if (p.startsWith('/')) {
      if (p === rp || p === rp + '/' || p === '/') rel = '';
      else if (rp && p.startsWith(rp + '/')) rel = p.slice(rp.length + 1);
      else { this.fallbackToCurrent(p); return; }
    } else {
      rel = this.curPath ? this.curPath + '/' + p : p;
    }
    rel = rel.replace(/^\/+/, '').replace(/\/+$/, '');
    this.api.fetchTree(rel).subscribe({
      next: (data: any) => {
        if (data && data.children) {
          this.stateService.set({ curPath: data.path || rel, displayPath: data.path || rel });
          this.loaded = { ...this.loaded, [data.path || rel]: data.children };
          this.stateService.set({ loaded: this.loaded });
          this.saveUiState();
        } else if (this.isImage(rel)) {
          this.openImage(rel);
        } else {
          this.api.fetchFile(rel).subscribe({
            next: (d2: any) => {
              if (d2 && d2.error) { this.fallbackToCurrent(p); return; }
              this.openFile(rel);
            },
            error: () => this.fallbackToCurrent(p)
          });
        }
      },
      error: () => this.fallbackToCurrent(p)
    });
  }

  fallbackToCurrent(badPath: string): void {
    const revert = this.current || this.curPath;
    this.api.fetchTree(this.curPath).subscribe({
      next: (data: any) => {
        const kids = (data && data.children) || [];
        let firstMd: string | null = null;
        for (const k of kids) {
          if (k.type === 'file' && this.isMarkdown(k.path)) { firstMd = k.path; break; }
        }
        this.stateService.set({ curPath: this.curPath, displayPath: revert });
        if (firstMd) {
          this.openFile(firstMd).then(() => this.stateService.set({ status: 'Not found: ' + badPath, displayPath: revert }));
        } else {
          this.stateService.set({ status: 'Not found: ' + badPath, displayPath: revert });
        }
        this.saveUiState();
      },
      error: () => {
        this.stateService.set({ curPath: this.curPath, displayPath: revert, status: 'Not found: ' + badPath });
      }
    });
  }

  onUp(): void {
    const idx = this.curPath.lastIndexOf('/');
    const parent = idx <= 0 ? '' : this.curPath.slice(0, idx);
    this.stateService.set({ curPath: parent, displayPath: parent });
    this.saveUiState();
  }

  onEditorChange(val: string): void {
    this.editorValue = val;
    this.stateService.set({ editorValue: val, content: val, dirty: true, status: 'Editing (unsaved)' });
    if (this.renderTimer) clearTimeout(this.renderTimer);
    this.renderTimer = setTimeout(() => {
      // preview re-renders via content state binding
    }, 150);
  }

  saveFile(): void {
    if (!this.current) return;
    const ta = this.elRef.nativeElement.querySelector('#editor') as HTMLTextAreaElement;
    const value = ta ? ta.value : this.editorValue;
    this.editorValue = value;
    this.api.putFile(this.current, value).subscribe({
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
