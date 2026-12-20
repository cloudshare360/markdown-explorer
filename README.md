# Markdown Explorer v2 (Fullstack)

Browser-based markdown explorer and editor served by a small Node HTTP server. Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right).

v2 splits the project into a backend (Node HTTP server) and a frontend (ES-module SPA) sharing the same REST API, so multiple frontend variants (Angular, React, Next.js, Vue.js) can be served by one backend.

## Project metadata

| Field | Value |
|---|---|
| Name | `markdown-explorer` |
| Version | 2.0.0 |
| Description | Browser markdown explorer/editor: file tree left, toolbar editor middle, live preview right |
| License | MIT |
| Runtime | Node.js (built-in `http`, `fs`, `path` — no runtime dependencies) |
| Dev dependencies | `jest`, `@cucumber/cucumber`, `@playwright/test` |
| CLI binary | `markdown-explorer` → `v2-fullstack/backend/bin/markdown-explorer.js` |
| Default URL | http://localhost:8088 |
| Published files | `v2-fullstack/backend`, `v2-fullstack/frontend` |
| State file | `/tmp/markdown-explorer-state.json` |

## Project layout

```
v1-monolith/            v1.0.0 snapshot (bin, public, test, sdlc docs, start/stop)
v2-fullstack/           v2 fullstack application
  backend/              Node HTTP server (src/app.js, src/cli.js, bin entry)
  frontend/             ES-module SPA (js/*, css/main.css, index.html)
  jest.config.backend.js
  jest.config.frontend.js
  cucumber.js
  playwright.config.js
  package.json          v2 manifest (scripts, version 2.0.0)
  package-lock.json
  start.sh / stop.sh    Lifecycle scripts (serve backend/bin/markdown-explorer.js)
  docs/                 v2 specs (SPECIFICATION.md, MODEL-REFERENCE.md)
  node_modules/
.kilo/                  Kilo agent configuration + skills
.gitignore
AGENTS.md               Agent/project conventions (v2)
README.md               This file (v2)
```

## Running

```bash
cd v2-fullstack
npm start                                  # node backend/bin/markdown-explorer.js → http://localhost:8088, root = cwd
./start.sh                                 # root = $PWD (launch dir)
MARKDOWN_EXPLORER_ROOT=/path ./start.sh    # explicit root
node backend/bin/markdown-explorer.js [folder] [-p port]
./stop.sh                                  # stops start.sh or nodemon instance
cd ..                                      # back to repo root
```

From the repo root:

```bash
./v2-fullstack/start.sh                    # root = cwd (repo root)
./v2-fullstack/stop.sh
```

Development mode (auto-restart on server file changes):

```bash
cd v2-fullstack
npm run dev                                # nodemon backend/bin/markdown-explorer.js
```

## Testing

```bash
cd v2-fullstack
npm test                                   # unit:backend + unit:frontend + api (cucumber) + e2e (playwright)
npm run test:unit:backend                  # Jest (58 tests)
npm run test:unit:frontend                 # Jest (9 tests)
npm run test:api                           # Cucumber (17 scenarios / 169 steps)
npm run test:e2e                           # Playwright (10 tests)
cd ..
```

## HTTP API

| Endpoint | Method | Behavior |
|---|---|---|
| `/api/tree?path=` | GET | Lazy one-level listing → `{ path, root, children }`; `path` relative (`''` = root), `root` absolute |
| `/api/file?path=` | GET | Read file → `{ path, content }`; read cap 2 MB (413 with `size`/`max`); binary sniff → 415 `{ binary: true }`; `offset`/`limit` return a chunk `{ path, content, offset, nextOffset, size, eof }` |
| `/api/file?path=` | PUT | Save file body → `{ ok, path, bytes }`; write cap 10 MB |
| `/api/raw?path=` | GET | Raw bytes with image content-type; used by image preview (25 MB cap); 403 outside root |
| `/api/state` | GET/PUT | Read/persist `{ file, expanded, treeWidth, rightWidth }` |
| `/` | GET | Serves `frontend/index.html` |

Ignored names: dotfiles, `node_modules`, `.git`, `data`, `build`, `dist`, `target`, `.terraform`, `.kilo`, `*.tfstate*`.

## Conventions

- No comments in code unless asked
- UI polish stays in the `<style>` block of `v2-fullstack/frontend/index.html`; no external CSS build
- Binary extensions never reach the editor — read-only binary message instead
- Tree loading is lazy; dirs marked `lazy` load children on demand
- State saved/restored via `/api/state`
- Large text files (>2 MB) open read-only in paged mode: first 64 KB page loads, scrolling near the bottom appends the next chunk
