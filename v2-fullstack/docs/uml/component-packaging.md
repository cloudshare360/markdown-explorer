# Component Diagram — Packaging & Boundaries

Deployable modules and their communication boundaries.

```mermaid
graph TD
    subgraph Browser["Browser (Client)"]
        UI[frontend/index.html<br/>SPA, 3-pane layout]
        JS[frontend/js/*.js<br/>ES modules: files, preview, tree,<br/>toolbar, api, state, store]
        CDN[(CDN externals<br/>marked, highlight.js,<br/>mermaid, drawio viewer)]
    end

    subgraph HTTP["HTTP (JSON + raw bytes)"]
        API[GET/PUT /api/tree,<br>/api/file, /api/raw,<br>/api/state]
    end

    subgraph Server["Node.js Server (backend/)"]
        CLI[bin/markdown-explorer.js<br/>thin entry]
        Main[src/cli.js<br/>parseArgs + main]
        App[src/app.js<br/>router by pathname]
        Routes[src/routes/*.js<br/>tree, file, raw, state, static]
        Lib[src/lib/*.js<br/>constants, content, paths,<br/>respond, state, tree]
    end

    subgraph FS["Filesystem (root directory)"]
        Files[(.md, .txt, images,<br/>draw.io, binaries)]
        StateFile[/tmp/markdown-explorer-state.json<br/>open file + expanded dirs]
    end

    UI -->|fetch / render| JS
    JS -->|fetch / JSON / raw| API
    API --> Server
    Server --> CLI
    CLI --> Main
    Main --> App
    App --> Routes
    Routes --> Lib
    Lib --> FS
    Routes -.-> StateFile
    CDN -.-> UI
```

## Component boundaries

| Boundary | Crossing tech | Purpose |
|---|---|---|
| Browser → HTTP | `fetch()` + JSON | Client requests tree/file/state |
| HTTP → Server | Node `http` | Route dispatch |
| Server → FS | `fs.readFile`/`readRange`/`writeFile` | Read/write files and state |
| Browser → CDN | `<script src>` | marked, hljs, mermaid, draw.io viewer |

## Packaging notes

- **Zero build step**: frontend ES modules load directly via `/js/main.js`; backend is plain Node `require()`.
- **Framework-free**: no Express/Fastify/NestJS — `http` built-in only.
- **Framework swap path**: replace `JS` bundle with React/Next/Vue; keep `API` contract unchanged.
