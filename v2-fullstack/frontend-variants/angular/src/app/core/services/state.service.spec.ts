import { TestBed } from '@angular/core/testing';
import { StateService } from './state.service';
import { AppState } from '../../models/app-state.model';

describe('StateService', () => {
  let service: StateService;

  const snapshot = (): AppState => JSON.parse(JSON.stringify(service.state));

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [StateService] });
    service = TestBed.inject(StateService);
  });

  it('starts with empty defaults', () => {
    const s = snapshot();
    expect(s.current).toBeNull();
    expect(s.dirty).toBe(false);
    expect(s.chunkedFile).toBeNull();
    expect(s.binaryFile).toBeNull();
    expect(s.curPath).toBe('');
    expect(s.rootPath).toBe('');
    expect(s.displayPath).toBe('');
    expect(s.content).toBe('');
    expect(s.editorValue).toBe('');
    expect(s.status).toBe('');
    expect(s.loadedDirs).toEqual({});
    expect(s.loaded).toEqual({});
  });

  it('merges partial updates without dropping other keys', () => {
    service.set({ current: 'a.md', dirty: true });
    const s = snapshot();
    expect(s.current).toBe('a.md');
    expect(s.dirty).toBe(true);
    expect(s.curPath).toBe('');
  });

  it('emits new state to subscribers', () => {
    const received: AppState[] = [];
    service.state$.subscribe(s => received.push(s));
    service.set({ status: 'Saved' });
    expect(received.length).toBeGreaterThanOrEqual(2);
    expect(received[received.length - 1].status).toBe('Saved');
  });

  it('reset restores initial defaults', () => {
    service.set({ current: 'x.md', dirty: true, status: 'Editing' });
    service.reset();
    const s = snapshot();
    expect(s.current).toBeNull();
    expect(s.dirty).toBe(false);
    expect(s.status).toBe('');
  });

  it('preserves chunkedFile and binaryFile across partial updates', () => {
    const cf = { path: 'big.txt', nextOffset: 65536, size: 100, eof: false, loading: false };
    service.set({ chunkedFile: cf });
    service.set({ content: 'x' });
    expect(snapshot().chunkedFile).toEqual(cf);
  });
});
