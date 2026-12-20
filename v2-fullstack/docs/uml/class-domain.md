# Class Diagram — Backend Domain Model

Domain classes and their relationships in the markdown-explorer backend.

```mermaid
classDiagram
    class CLI {
        +parseArgs(args) : {port, root, help}
        +main(args) : Server
    }
    class App {
        +createRequestHandler(root) : Handler
        +createServer(root) : Server
    }
    class RouteHandler {
        <<interface>>
        +handle(req, res, ctx)
    }
    class TreeRoute {
        +handleTree(req, res, {root, url})
    }
    class FileRoute {
        +handleFile(req, res, {root, url})
    }
    class RawRoute {
        +handleRaw(req, res, {root, url})
    }
    class StateRoute {
        +handleState(req, res)
    }
    class StaticRoute {
        +handleStatic(req, res, {url})
    }
    class Constants {
        <<constants>>
        IGNORE_DIRS : Set
        MAX_READ : 2 MB
        MAX_WRITE : 10 MB
        MAX_RAW : 25 MB
        PROBE_BYTES : 8192
        STATE_FILE : '/tmp/markdown-explorer-state.json'
        RAW_TYPES : Map
        STATIC_TYPES : Map
    }
    class Content {
        +isBinaryBuffer(buf) : boolean
        +readRange(file, start, length, cb) : Buffer
        +utf8SafeLength(buf, atEof) : number
    }
    class Paths {
        +safePath(root, rel) : abs | null
    }
    class Respond {
        +send(res, code, body, type)
        +json(res, code, obj)
    }
    class State {
        +loadState() : {file, expanded}
        +saveState(state)
    }
    class Tree {
        +ignored(name) : boolean
        +buildTree(dir, rel, lazy) : Entry[]
    }

    CLI --> App : uses
    App --> RouteHandler : dispatches to
    RouteHandler <|.. TreeRoute : implements
    RouteHandler <|.. FileRoute : implements
    RouteHandler <|.. RawRoute : implements
    RouteHandler <|.. StateRoute : implements
    RouteHandler <|.. StaticRoute : implements
    FileRoute --> Constants : uses limits
    FileRoute --> Paths : uses safePath
    FileRoute --> Content : probe + range read
    StateRoute --> State : load/save
    TreeRoute --> Tree : build listing
    StaticRoute --> Constants : MIME types
    Content --> Paths : n/a (independent)
```

## Class responsibilities

| Class | Responsibility |
|---|---|
| `CLI` | Argument parsing, server lifecycle |
| `App` | HTTP router by pathname |
| `TreeRoute` | `/api/tree` — one-level lazy directory listing |
| `FileRoute` | `/api/file` — GET plain/range/binary probe + PUT |
| `RawRoute` | `/api/raw` — raw bytes for images/downloads |
| `StateRoute` | `/api/state` — persist open file / expanded dirs |
| `StaticRoute` | Serve `frontend/` assets, SPA fallback |
| `Constants` | Limits, ignore dirs, MIME maps |
| `Content` | Binary sniff, ranged reads, UTF-8-safe boundaries |
| `Paths` | Traversal-safe path resolution |
| `Respond` | Response helpers (Cache-Control: no-store) |
| `State` | State file load/save |
| `Tree` | Ignore filter + sorted one-level build |

## Relationships

- `App` owns the router; every `RouteHandler` is plugged in by pathname.
- `FileRoute` composes `Paths` (safety), `Content` (probe/range), `Constants` (limits).
- `TreeRoute` composes `Tree` (listing) and `Paths` (safety).
- `StateRoute` composes `State` (persistence).
- All routes use `Respond` for uniform, cache-disabled JSON responses.
