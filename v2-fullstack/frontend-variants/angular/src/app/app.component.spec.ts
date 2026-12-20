import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { AppComponent } from './app.component';
import { ApiService } from './core/services/api.service';
import { StateService } from './core/services/state.service';

describe('AppComponent (logic)', () => {
  let fixture: ComponentFixture<AppComponent>;
  let component: AppComponent;
  let api: ApiService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [HttpClientTestingModule],
      providers: [ApiService, StateService],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    api = TestBed.inject(ApiService);
    const emptyObs = { subscribe: () => ({ unsubscribe: () => {} }) } as any;
    api.fetchTree = () => emptyObs as any;
    api.fetchFile = () => emptyObs as any;
    api.fetchChunk = () => emptyObs as any;
    api.saveState = () => emptyObs as any;
    api.loadState = () => emptyObs as any;
    api.putFile = () => emptyObs as any;
    fixture.detectChanges();
  });

  it('detects image extensions', () => {
    expect((component as any).isImage('a.png')).toBe(true);
    expect((component as any).isImage('b.JPEG')).toBe(true);
    expect((component as any).isImage('c.gif')).toBe(true);
    expect((component as any).isImage('doc.md')).toBe(false);
  });

  it('detects binary extensions', () => {
    expect((component as any).isBinaryExt('archive.tar.gz')).toBe(true);
    expect((component as any).isBinaryExt('file.pdf')).toBe(true);
    expect((component as any).isBinaryExt('notes.md')).toBe(false);
    expect((component as any).isBinaryExt('noext')).toBe(false);
  });

  it('isBinaryFile is driven by the binaryFile state, not by extension', () => {
    component.binaryFile = null;
    expect(component.isBinaryFile).toBe(false);
    // an image extension must NOT count as binary
    component.current = 'image.png';
    expect(component.isBinaryFile).toBe(false);
    expect(component.isImageFile).toBe(true);
    // a real binary sets binaryFile
    component.binaryFile = 'archive.tar.gz';
    expect(component.isBinaryFile).toBe(true);
  });

  it('showBinaryMessage sets binaryFile and a read-only editor value', () => {
    component.showBinaryMessage('archive.tar.gz');
    expect(component.binaryFile).toBe('archive.tar.gz');
    expect(component.editorValue).toContain('Binary file:');
    expect(component.dirty).toBe(false);
    expect(component.status).toContain('Binary file');
    expect(component.displayPath).toBe('archive.tar.gz');
  });

  it('openImage sets image preview state without loading content', () => {
    component.openImage('image.png');
    expect(component.current).toBe('image.png');
    expect(component.displayPath).toBe('image.png');
    expect(component.content).toBe('');
    expect(component.status).toBe('Image preview');
  });

  it('onNavigate updates curPath and displayPath to the folder', () => {
    component.onNavigate('sub');
    expect(component.curPath).toBe('sub');
    expect(component.displayPath).toBe('sub');
  });

  it('onUp moves to the parent directory and updates displayPath', () => {
    component.curPath = 'sub/deep';
    component.onUp();
    expect(component.curPath).toBe('sub');
    expect(component.displayPath).toBe('sub');
  });

  it('onUp at root stays at root', () => {
    component.curPath = '';
    component.onUp();
    expect(component.curPath).toBe('');
    expect(component.displayPath).toBe('');
  });

  it('saveFile reads the live editor DOM value and persists it', () => {
    component.current = 'save-test.md';
    const ta = document.createElement('textarea');
    ta.id = 'editor';
    ta.value = '# Saved via E2E\n';
    fixture.nativeElement.appendChild(ta);
    const calls: any[] = [];
    api.putFile = ((path: string, content: string) => { calls.push([path, content]); return { subscribe: () => ({ unsubscribe: () => {} }) } as any; }) as any;
    component.saveFile();
    expect(calls).toEqual([['save-test.md', '# Saved via E2E\n']]);
    fixture.nativeElement.removeChild(ta);
  });

  it('saveFile is a no-op when no file is open', () => {
    component.current = null;
    const calls: any[] = [];
    api.putFile = ((path: string, content: string) => { calls.push([path, content]); return { subscribe: () => ({ unsubscribe: () => {} }) } as any; }) as any;
    component.saveFile();
    expect(calls).toEqual([]);
  });

  it('onEditorChange updates editorValue, content and dirty flag', () => {
    component.onEditorChange('# new');
    expect(component.editorValue).toBe('# new');
    expect(component.dirty).toBe(true);
    expect(component.status).toBe('Editing (unsaved)');
  });

  it('onToolbarCmd inserts a bold snippet and marks dirty', () => {
    const ta = document.createElement('textarea');
    ta.id = 'editor';
    ta.value = 'hello';
    fixture.nativeElement.appendChild(ta);
    (ta as any).selectionStart = 0;
    (ta as any).selectionEnd = 5;
    const origSel = window.getSelection;
    (window as any).getSelection = () => ({ toString: () => 'hello' });
    component.onToolbarCmd('bold');
    expect(ta.value).toBe('**hello**');
    expect(component.dirty).toBe(true);
    fixture.nativeElement.removeChild(ta);
    (window as any).getSelection = origSel;
  });

  it('insertMarkdown wraps selections for each command', () => {
    expect((component as any).insertMarkdown('bold', 'x')).toBe('**x**');
    expect((component as any).insertMarkdown('italic', 'x')).toBe('*x*');
    expect((component as any).insertMarkdown('h2', 'x')).toBe('## x');
    expect((component as any).insertMarkdown('ul', 'x')).toBe('- x');
    expect((component as any).insertMarkdown('hr', '')).toBe('---');
  });

  it('cmdLabel returns a label for known commands and the command itself otherwise', () => {
    expect(component.cmdLabel('bold')).toBe('B');
    expect(component.cmdLabel('h1')).toBe('H1');
    expect(component.cmdLabel('unknown')).toBe('unknown');
  });
});
