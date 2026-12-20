import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { PreviewComponent } from './preview.component';

@Component({
  selector: 'app-host',
  template: `<app-preview [current]="current" [content]="content" [chunkedFile]="chunkedFile"
    [binaryFile]="binaryFile" [isImageFile]="isImageFile" [isBinaryFile]="isBinaryFile"></app-preview>`
})
class HostComponent {
  current = '';
  content = '';
  chunkedFile: any = null;
  binaryFile: string | null = null;
  isImageFile = false;
  isBinaryFile = false;
}

describe('PreviewComponent', () => {
  let hostFixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const pane = (): HTMLElement => document.getElementById('preview') as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [PreviewComponent, HostComponent] }).compileComponents();
    hostFixture = TestBed.createComponent(HostComponent);
    host = hostFixture.componentInstance;
    hostFixture.detectChanges();
  });

  it('shows an empty note when no file is selected', () => {
    host.current = '';
    hostFixture.detectChanges();
    expect(pane().textContent).toContain('Select a file to preview');
  });

  it('shows a binary note for binary files', () => {
    host.current = 'a.pdf';
    host.isBinaryFile = true;
    hostFixture.detectChanges();
    expect(pane().textContent).toContain('Binary file');
  });

  it('renders an image preview for image files', () => {
    host.current = 'image.png';
    host.isImageFile = true;
    hostFixture.detectChanges();
    const img = pane().querySelector('img.image-preview') as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toContain('image.png');
  });

  it('renders markdown content into the preview pane', () => {
    host.current = 'doc.md';
    host.content = '# Hello';
    host.isBinaryFile = false;
    host.isImageFile = false;
    hostFixture.detectChanges();
    // mocked marked wraps content in <p>; ensure content rendered (not the empty note)
    expect(pane().textContent).toContain('Hello');
    expect(pane().textContent).not.toContain('Select a file to preview');
  });

  it('renders chunked file content as plain text without markdown parsing', () => {
    host.current = 'big.txt';
    host.chunkedFile = { path: 'big.txt', nextOffset: 10, size: 100, eof: false, loading: false };
    host.content = 'line1\nline2';
    hostFixture.detectChanges();
    expect(pane().textContent).toContain('line1');
    expect(pane().querySelector('p')).toBeFalsy();
  });

  it('renders mermaid code blocks as .mermaid divs for mermaid.run', () => {
    // marked.parse stub returns raw text; simulate the pre-code replacement by feeding content
    // that the real marked would turn into a mermaid block. We test the render path doesn't throw
    // and that mermaid is initialized.
    const mermaidRun = jest.fn(() => Promise.resolve());
    (window as any).mermaid = { initialize: () => {}, run: mermaidRun };
    host.current = 'diag.md';
    host.content = 'sequenceDiagram\n  A->>B: hi';
    hostFixture.detectChanges();
    expect(mermaidRun).toHaveBeenCalled();
  });

  it('does not fail when CDN libraries are absent (guarded)', () => {
    delete (window as any).marked;
    delete (window as any).mermaid;
    delete (window as any).hljs;
    host.current = 'doc.md';
    host.content = '# Hi';
    hostFixture.detectChanges();
    // should not throw; preview pane exists
    expect(pane()).toBeTruthy();
  });
});
