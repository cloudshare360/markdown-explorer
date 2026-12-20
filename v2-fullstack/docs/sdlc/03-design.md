# 03-design.md — Architecture & High-Level Design (v2-fullstack back-end)

Reverse-engineered design of the v2-fullstack back-end. No framework: plain Node `http` built-ins, modular separation into `app` (router), `routes` (handlers), `lib` (pure logic), `bin` (thin CLI entry).

## Architecture

```mermaid
flowchart TB
    subgraph FE["Frontend (vanilla ES modules, no build)"]
        html[frontend/index.html]
        main[js/main.js<br/>wiring + init]
        mods[js/*.js<br/>files preview tree navigation<br/>toolbar splitters state store api logic address utils]
        html --> main
        main --> mods
    end

    subgraph BE["Backend (Node http, no framework)"]
        bin[bin/markdown-explorer.js<br/>thin entry]
        cli[src/cli.js<br/>parseArgs + main]
        app[src/app.js<br/>router by pathname]
        routes[src/routes/*.js<br/>tree file raw state static]
        lib[src/lib/*.js<br/>constants content paths<br/>respond state tree]
        bin --> cli --> app --> routes --> lib
    end

    mods -- "fetch / JSON / raw bytes" --> app
    lib -. "shared logic" .-> routes

    stateFile[("/tmp/markdown-explorer-state.json")]
    routes --> stateFile
```

Layers:
- **bin/cli** — argument parsing, lifecycle (only listens when run directly).
- **app** — single router dispatching by pathname to route handlers.
- **routes** — HTTP concerns: path safety, status codes, body reading, responses.
- **lib** — reusable, testable logic with no HTTP coupling (content sniffing, UTF-8-safe ranged reads, path safety, tree building, state persistence, response helpers, constants/MIME maps).

## Key design decisions

1. **No framework / no build.** Node built-ins only (`http`, `fs`, `path`); frontend is ES modules loaded directly. Maximizes portability and avoids dependency drift.
2. **Router by pathname** in `app.js` keeps `cli` free of URL logic; each route owns its params (`url.searchParams`).
3. **Thin entry** (`bin/markdown-explorer.js` just calls `cli.main`) so the module is importable/tests without side effects; server listens only under `require.main`/direct invocation.
4. **stateless request handling + external state file.** Per-request stateless; open file/expanded dirs persisted to `/tmp/markdown-explorer-state.json` via `/api/state`.
5. **Content sniff before serving text.** Every `/api/file` GET probes the first 8 KB for binary → 415 before any read/return, so binaries never reach the editor.
6. **Ranged reads with UTF-8-safe boundaries.** `readRange` reads in ≤64 KB chunks; `utf8SafeLength` trims an incomplete trailing sequence so chunks concatenate losslessly and `nextOffset` is byte-exact. Range mode bypasses the 2 MB plain cap for paging.
7. **Plain vs range mode disambiguation.** Presence of either `offset` or `limit` switches to range mode; plain mode enforces `MAX_READ` (2 MB) → 413 for large files (frontend falls back to chunked paging).
8. **Static serving confined to `frontend/`.** `static.js` resolves under `FRONTEND_DIR` with a traversal guard; `/` maps to `index.html`; `/favicon.ico` → 204; unknown paths → 404 text.
9. **Path safety centralised** in `lib/paths.js` (`safePath`) and reused by every route; traversal outside root → 403 `Forbidden path`.
10. **Response convention** in `lib/respond.js`: `Cache-Control: no-store`, JSON bodies with `error` on failure.

## Data flow (request)

```
client → http server → app.createRequestHandler
  → route handler: parse query → safePath (403) → fs stat/exists (404)
  → content-specific logic (binary probe / range / size cap / write)
  → lib.respond.json | send (Cache-Control: no-store) → res.end
```

## Component responsibilities

| Component | Responsibility |
|---|---|
| `bin/markdown-explorer.js` | Entry: delegate to `cli.main` |
| `cli.js` | Parse args, build/start server, log |
| `app.js` | Route dispatch by pathname |
| `routes/tree.js` | `/api/tree` one-level lazy listing |
| `routes/file.js` | `/api/file` GET (plain/range/binary probe) + PUT |
| `routes/raw.js` | `/api/raw` byte-serving for images/downloads |
| `routes/state.js` | `/api/state` GET/PUT persistence |
| `routes/static.js` | Serve `frontend/` static assets, favicon, SPA fallback |
| `lib/constants.js` | Limits, ignore dirs, MIME maps |
| `lib/content.js` | Binary sniff, ranged read, UTF-8-safe length |
| `lib/paths.js` | `safePath` traversal guard |
| `lib/respond.js` | Response helpers (json/send, no-store) |
| `lib/state.js` | Load/save state file |
| `lib/tree.js` | Ignore filter + one-level build (dirs first, sorted) |

## Known gaps / out of scope
- No auth/multi-user; no directory watching; no WebSocket push; no write conflict detection; no server-side rendering; no file create/delete/rename; no body size limit on `/api/state` PUT; `/api/file` PUT has no binary sniff (text-only by contract).
