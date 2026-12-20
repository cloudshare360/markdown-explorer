# URL Design — API Route Contract

The backend exposes a single Node `http` server with JSON/raw endpoints. All paths are relative to a configurable root directory; traversal outside root is rejected (403).

## Route table

| Method | Path | Query params | Description |
|---|---|---|---|
| `GET` | `/` | — | Serve SPA `frontend/index.html` |
| `GET` | `/api/tree` | `?path=` (rel; optional; absolute inside root accepted) | One-level lazy directory listing `{ path, root, children }`. Dirs carry `lazy: true`. |
| `GET` | `/api/file` | `?path=` (+ optional `offset`, `limit`) | Plain read: `200 { path, content }`; >2 MB → `413`. Range mode (either `offset` or `limit` present): `200 { path, content, offset, nextOffset, size, eof }`. Binary sniff → `415`. |
| `PUT` | `/api/file` | `?path=` + `text/plain` body | Save file → `200 { ok, path, bytes }`. Cap 10 MB → `413`. |
| `GET` | `/api/raw` | `?path=` | Raw bytes with content-type from extension map. Cap 25 MB → `413`. |
| `GET\|PUT` | `/api/state` | — | GET → `{ file, expanded }`; PUT → store JSON verbatim → `200 { ok }`. |
| `GET` | `/favicon.ico` | — | `204` empty |
| `GET` | `/<static>` | — | Serve from `frontend/` (css, js, etc.) |

## URL design principles

1. **Resource-oriented**: nouns (`tree`, `file`, `raw`, `state`), not verbs.
2. **Relative paths everywhere**: `path` query param is relative to root; root itself is `''`. Absolute paths inside root are accepted by `safePath`.
3. **Range mode via optional params**: presence of `offset` or `limit` switches `/api/file` to chunked read; plain mode enforces the 2 MB cap.
4. **Consistent error shape**: JSON `{ error: <string>, ... }` + `Cache-Control: no-store` on every response.
5. **Idempotent reads**: `GET` never mutates; only `PUT /api/file` and `PUT /api/state` write.

## Path safety (`safePath`)

```
safePath(root, rel):
  if !rel → root
  abs = path.resolve(root, rel)
  if abs !== root && !abs.startsWith(root + path.sep) → null   // 403
  return abs
```

- Dotfiles / `node_modules` / `.git` / `data` / `build` / `dist` / `target` / `.terraform` / `.kilo` / `*.tfstate*` are ignored in tree listings.
- Traversal sequences (`..`) are neutralized by `path.resolve` + prefix check.

## Examples

```
GET  /api/tree?path=                          → root listing
GET  /api/tree?path=v2-fullstack/docs         → one level of docs/
GET  /api/file?path=README.md                 → plain text (≤2 MB)
GET  /api/file?path=big.txt&offset=0&limit=65536   → first chunk (range mode)
GET  /api/file?path=big.txt&offset=65536&limit=65536 → next chunk
PUT  /api/file?path=notes.md  (body: "hello") → save
GET  /api/raw?path=image.png                  → image/png bytes
GET  /api/state                               → { file, expanded }
PUT  /api/state  (body: {file:"a.md",expanded:["b"]}) → persist state
```

## URL design mode — how to extend

When adding a new endpoint:

1. **Choose resource noun** (e.g., `/api/search`, `/api/history`).
2. **Add route dispatch** in `backend/src/app.js`: `if (p === '/api/search') return handleSearch(...)`.
3. **Implement handler** in `backend/src/routes/search.js` following the `json(res, code, obj)` convention.
4. **Add `safePath` guard** if the endpoint touches the filesystem.
5. **Add Cucumber scenario** in `backend/test/features/api.feature` + steps.
6. **Add Playwright E2E test** in `frontend/test/e2e/app.spec.js` if UI-visible.

## Reverse-engineering note

These URLs were reverse-engineered from the implementation (`backend/src/routes/*.js`). They are stable within v2 but not versioned (no `/api/v1/`) — the tool targets single-user local use, so breaking changes are acceptable with a version bump.
