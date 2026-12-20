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
  displayPath: string;
  content: string;
  editorValue: string;
  status: string;
  loaded: Record<string, any[]>;
}
