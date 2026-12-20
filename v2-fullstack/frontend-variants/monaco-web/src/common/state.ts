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
  renderTimer: ReturnType<typeof setTimeout> | null;
  loadedDirs: Record<string, boolean>;
  curPath: string;
  rootPath: string;
  treeBase: string;
}

export const initialState: AppState = {
  current: null,
  dirty: false,
  chunkedFile: null,
  binaryFile: null,
  CHUNK_SIZE: 65536,
  renderTimer: null,
  loadedDirs: {},
  curPath: '',
  rootPath: '',
  treeBase: ''
};

export let state: AppState = { ...initialState };
