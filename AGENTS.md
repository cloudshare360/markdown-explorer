# Markdown Explorer v2 (Fullstack)

Browser-based markdown explorer / editor served by a small Node HTTP server. Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right).

## Project layout

- `v1-monolith/` — v1.0.0 snapshot (`bin/`, `public/`, `test/`, `docs/sdlc/`, `start.sh`, `stop.sh`)
- `v2-fullstack/` — v2 fullstack application
  - `backend/bin/markdown-explorer.js` — Node HTTP server CLI (thin entry requiring `../src/cli`). Endpoints: `GET /api/tree?path=...` (lazy, one level; response `{ path, root, children }` — `path` relative, `root` absolute), `GET /api/file?path=...` (raw text; binary content sniff → 415; `offset`/`limit` params return ranged chunks `{ content, offset, nextOffset, size, eof }`; default read cap 2MB → 413 `{ error, size, max }`), `PUT /api/file?path=...` (save, cap 10MB), `GET /api/raw?path=...` (raw bytes with image content-type, 25MB cap), `GET|PUT /api/state`. `safePath()` rejects traversal outside root (403). Serves `frontend/index.html` at `/`. State persisted to `/tmp/markdown-explorer-state.json`. Ignored dirs: `node_modules`, `.git`, `data`, `build`, `dist`, `target`, `.terraform`, `.kilo`, dotfiles, `*.tfstate*`.
  - `backend/src/` — `app.js`, `cli.js`, `lib/*` (constants, content, paths, respond, state, tree), `routes/*` (file, raw, state, static, tree), `test/*` (unit + cucumber features)
  - `frontend/` — ES-module SPA (`js/*`, `css/main.css`, `index.html`, `test/`)
  - `jest.config.backend.js`, `jest.config.frontend.js` — Jest unit test configs
  - `cucumber.js` — Cucumber API test config
  - `playwright.config.js` — Playwright E2E config (webServer on port 8123, channel chrome)
  - `package.json` — v2 manifest (scripts, version 2.0.0); `frontend/package.json` (type: module)
  - `start.sh` / `stop.sh` — lifecycle scripts (serve `backend/bin/markdown-explorer.js`, root = launch dir)
  - `docs/` — `SPECIFICATION.md`, `MODEL-REFERENCE.md`
  - `node_modules/`
- `.kilo/` — Kilo agent configuration + skills (`skills/markdown-explorer/SKILL.md`)
- `.gitignore`, `AGENTS.md`, `README.md` (v2)

## Running

- `cd v2-fullstack && npm start` → `node backend/bin/markdown-explorer.js` → http://localhost:8088 (root = cwd)
- `cd v2-fullstack && npm run dev` → `nodemon backend/bin/markdown-explorer.js` (auto-restart on server file changes)
- `./v2-fullstack/start.sh` — same, defaults root to `$PWD` (the directory where start.sh is run); override via `MARKDOWN_EXPLORER_ROOT` env var
- `cd v2-fullstack && node backend/bin/markdown-explorer.js [folder] [-p port]` — custom root/port
- `./v2-fullstack/stop.sh` — stop the pid-file server, nodemon dev server, or anything listening on port 8088

## Testing

- `cd v2-fullstack && npm test` → `test:unit:backend` + `test:unit:frontend` + `test:api` + `test:e2e`
- `npm run test:unit:backend` → Jest (58 tests)
- `npm run test:unit:frontend` → Jest (9 tests)
- `npm run test:api` → Cucumber (17 scenarios / 169 steps)
- `npm run test:e2e` → Playwright (10 tests)

## Conventions

- Do not add comments to code unless asked.
- Keep UI polish inside the `<style>` block of `v2-fullstack/frontend/index.html`; no external CSS build step.
- Binary extensions (`BINARY_EXT`) must never be loaded into the editor as editable text — show a read-only binary message in the middle editor pane instead (no alert); images render in the rightmost preview pane via `/api/raw` (read-only).
- Tree loading is lazy (one level per expand); dirs marked `lazy` load children on demand.
- Tree rows (folders and files) share the same base padding; nesting comes only from `.indent` (do not hard-code extra padding on `.file`).
- State (open file + expanded dirs) saved/restored via `/api/state`.
- Editor input debounced at 150ms before preview re-render.
- Large text files (>2 MB): opened read-only in paged mode; first 64 KB chunk loads, scrolling near the bottom loads the next chunk; `hljs.highlightElement` is skipped for chunked files to avoid main-thread blocking.

## Model selection (agent configuration)

Per-task model/variant guidance and the framework→LLM matrix live in `.kilo/skills/markdown-explorer/SKILL.md` ("Model selection (free tier)" + "Framework-to-LLM matrix") and `v2-fullstack/docs/MODEL-REFERENCE.md`. When adding frontend/backend frameworks, match the model to the framework and role per that matrix.

