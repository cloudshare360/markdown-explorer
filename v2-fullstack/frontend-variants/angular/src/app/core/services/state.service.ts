import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { AppState, ChunkedFile } from '../../models/app-state.model';
export { AppState, ChunkedFile } from '../../models/app-state.model';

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
    displayPath: '',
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
