const API_BASE = (typeof window !== 'undefined' && (window as any).API_BASE) || 'http://localhost:8088';

export async function fetchTree(path: string): Promise<any> {
  const url = API_BASE + '/api/tree' + (path ? '?path=' + encodeURIComponent(path) : '');
  const r = await fetch(url);
  return r.json();
}

export async function fetchFile(path: string): Promise<any> {
  const r = await fetch(API_BASE + '/api/file?path=' + encodeURIComponent(path));
  return r.json();
}

export async function fetchChunk(path: string, offset: number, limit: number): Promise<any> {
  const r = await fetch(API_BASE + '/api/file?path=' + encodeURIComponent(path) + '&offset=' + offset + '&limit=' + limit);
  return r.json();
}

export async function putFile(path: string, content: string): Promise<any> {
  const r = await fetch(API_BASE + '/api/file?path=' + encodeURIComponent(path), {
    method: 'PUT',
    headers: { 'Content-Type': 'text/plain' },
    body: content
  });
  return r.json();
}

export function rawUrl(path: string): string {
  return API_BASE + '/api/raw?path=' + encodeURIComponent(path);
}

export async function loadState(): Promise<any> {
  const r = await fetch(API_BASE + '/api/state');
  return r.json();
}

export async function saveState(stateObj: any): Promise<any> {
  const r = await fetch(API_BASE + '/api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(stateObj)
  });
  return r.json();
}
