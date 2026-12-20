import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ChunkedFile {
  path: string;
  nextOffset: number;
  size: number;
  eof: boolean;
  loading: boolean;
}

export interface AppState {
  current: string | null;
  dirty: boolean;
  chunkedFile: ChunkedFile | null;
  binaryFile: string | null;
  CHUNK_SIZE: number;
  loadedDirs: Record<string, boolean>;
  curPath: string;
  rootPath: string;
  treeBase: string;
  content: string;
  editorValue: string;
  status: string;
  loaded: Record<string, any[]>;
}

@Injectable({ providedIn: 'root' })
export class StateService {
  private initialState: AppState = {
    current: null,
    dirty: false,
    chunkedFile: null,
    binaryFile: null,
    CHUNK_SIZE: 65536,
    loadedDirs: {},
    curPath: '',
    rootPath: '',
    treeBase: '',
    content: '',
    editorValue: '',
    status: '',
    loaded: {}
  };

  private stateSubject = new BehaviorSubject<AppState>({ ...this.initialState });
  state$ = this.stateSubject.asObservable();

  get state(): AppState {
    return this.stateSubject.value;
  }

  set(partial: Partial<AppState>): void {
    this.stateSubject.next({ ...this.stateSubject.value, ...partial });
  }

  reset(): void {
    this.stateSubject.next({ ...this.initialState });
  }
}
