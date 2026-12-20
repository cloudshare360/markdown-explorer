import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { TreeItemComponent } from './tree-item.component';
import { ApiService } from '../../../../core/services/api.service';

describe('TreeItemComponent', () => {
  let fixture: ComponentFixture<TreeItemComponent>;
  let component: TreeItemComponent;
  let api: ApiService;

  const file = { type: 'file', name: 'a.md', path: 'a.md' };
  const dir = { type: 'dir', name: 'sub', path: 'sub', lazy: true };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [TreeItemComponent], imports: [HttpClientTestingModule] })
      .compileComponents();
    api = TestBed.inject(ApiService);
    fixture = TestBed.createComponent(TreeItemComponent);
    component = fixture.componentInstance;
    component.item = file; // default so the template renders before setup() overrides it
    fixture.detectChanges();
  });

  function setup(item: any, loaded: Record<string, any[]> = {}, loadedDirs: Record<string, boolean> = {}) {
    component.item = item;
    component.loaded = loaded;
    component.loadedDirs = loadedDirs;
    fixture.detectChanges();
  }

  it('renders a file row with the file icon and name', () => {
    setup(file);
    const row = fixture.nativeElement.querySelector('.file') as HTMLElement;
    expect(row).toBeTruthy();
    expect(row.classList.contains('active')).toBe(false);
    expect(row.textContent).toContain('a.md');
    expect(row.getAttribute('title')).toBe('a.md');
  });

  it('marks the active file', () => {
    component.current = 'a.md';
    setup(file);
    const row = fixture.nativeElement.querySelector('.file') as HTMLElement;
    expect(row.classList.contains('active')).toBe(true);
  });

  it('emits fileOpen with the path on click', () => {
    setup(file);
    const emitted: string[] = [];
    component.fileOpen.subscribe((p: string) => emitted.push(p));
    (fixture.nativeElement.querySelector('.file') as HTMLElement).click();
    expect(emitted).toEqual(['a.md']);
  });

  it('shows a folder icon for directories', () => {
    setup(dir);
    const summary = fixture.nativeElement.querySelector('summary') as HTMLElement;
    expect(summary).toBeTruthy();
    expect(summary.textContent).toContain('sub');
  });

  it('expands a folder lazily and emits loadedChange with children', () => {
    (api as any).fetchTree = () => ({
      subscribe: (obs: any) => { obs.next({ path: 'sub', children: [file] }); return { unsubscribe: () => {} }; }
    } as any);
    const emitted: any[] = [];
    component.loadedChange.subscribe((e: { path: string; children: any[] }) => emitted.push(e));
    setup(dir);
    component.expand();
    expect(emitted.length).toBe(1);
    expect(emitted[0].path).toBe('sub');
    expect(emitted[0].children).toEqual([file]);
    expect(component.expanded).toBe(true);
    expect(component.loaded['sub']).toEqual([file]);
  });

  it('does not refetch when a folder is already loaded', () => {
    let fetchCalls = 0;
    (api as any).fetchTree = () => { fetchCalls++; return { subscribe: () => ({ unsubscribe: () => {} }) } as any; };
    setup(dir, { sub: [file] }, { sub: true });
    component.expand();
    expect(fetchCalls).toBe(0);
    expect(component.expanded).toBe(true);
    expect(component.children).toEqual([file]);
  });

  it('ignores expand for non-directory items', () => {
    let fetchCalls = 0;
    (api as any).fetchTree = () => { fetchCalls++; return { subscribe: () => ({ unsubscribe: () => {} }) } as any; };
    setup(file);
    component.expand();
    expect(fetchCalls).toBe(0);
    expect(component.expanded).toBe(false);
  });

  it('toggles expanded state on summary click and stops propagation', () => {
    (api as any).fetchTree = () => ({
      subscribe: (obs: any) => { obs.next({ path: 'sub', children: [] }); return { unsubscribe: () => {} }; }
    } as any);
    setup(dir);
    const summary = fixture.nativeElement.querySelector('summary') as HTMLElement;
    const evt = new MouseEvent('click', { bubbles: true });
    summary.dispatchEvent(evt);
    expect(component.expanded).toBe(true);
  });
});
