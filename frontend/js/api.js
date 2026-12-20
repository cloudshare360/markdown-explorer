export function fetchTree(path) {
  const url = '/api/tree' + (path ? '?path=' + encodeURIComponent(path) : '');
  return fetch(url).then(r => r.json());
}

export function fetchFile(path) {
  return fetch('/api/file?path=' + encodeURIComponent(path)).then(r => r.json());
}

export function fetchChunk(path, offset, limit) {
  return fetch('/api/file?path=' + encodeURIComponent(path) + '&offset=' + offset + '&limit=' + limit).then(r => r.json());
}

export function putFile(path, content) {
  return fetch('/api/file?path=' + encodeURIComponent(path), {
    method: 'PUT',
    headers: { 'Content-Type': 'text/plain' },
    body: content
  }).then(r => r.json());
}

export function rawUrl(path) {
  return '/api/raw?path=' + encodeURIComponent(path);
}
