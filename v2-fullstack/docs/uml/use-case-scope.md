# Use Case Diagram — Scope & Actors

Actors and their goals in markdown-explorer. Rendered as a mermaid `graph` (mermaid has no native `useCaseDiagram`, so actors/goals are modeled with styled nodes).

```mermaid
graph TD
    subgraph Actors["Actors"]
        U[((👤 User))]:::actor
        Dev[((🔧 Developer / Admin))]:::actor
    end

    subgraph Goals["User Goals"]
        Browse[("Browse file tree")]:::goal
        OpenText[("Open & edit text file")]:::goal
        OpenLarge[("Open large file read-only<br/>in chunks")]:::goal
        ViewImage[("View image")]:::goal
        Save[("Save edits (Ctrl+S)")]:::goal
        GoTo[("Jump to path via address bar")]:::goal
        ExpandDir[("Expand / collapse folders")]:::goal
        RestoreState[("Restore open file +<br/>expanded dirs from state")]:::goal
    end

    subgraph System["markdown-explorer system"]
        UI[UI: tree + editor + preview]:::sys
        API[Node HTTP API]:::sys
        FS[Filesystem root]:::sys
    end

    U --> Browse
    U --> OpenText
    U --> OpenLarge
    U --> ViewImage
    U --> Save
    U --> GoTo
    U --> ExpandDir
    Dev --> RestoreState
    
    Browse -.-> UI
    OpenText -.-> UI
    OpenLarge -.-> UI
    ViewImage -.-> UI
    Save -.-> UI
    GoTo -.-> UI
    ExpandDir -.-> UI
    RestoreState -.-> API
    
    UI <--> API
    API <--> FS

    classDef actor fill:#f9d79b,stroke:#e67e22,stroke-width:2px;
    classDef goal fill:#d5f5e3,stroke:#27ae60,stroke-width:2px;
    classDef sys fill:#aed6f1,stroke:#3498db,stroke-width:2px;
```

## Use case descriptions

| Use case | Actor | Description | Success outcome |
|---|---|---|---|
| Browse file tree | User | Expand folders, lazy-load one level at a time | Tree shows children of selected dir |
| Open & edit text file | User | Click a `.md`/`.txt` file, edit in textarea | Editor shows content; dirty flag set |
| Open large file read-only | User | Open file > 2 MB | Paged chunks load; scroll loads more; read-only |
| View image | User | Click `.png`/`.jpg`/`.svg` | Image renders in preview via `/api/raw` |
| Save edits | User | Ctrl+S or Save button | File written via PUT; dirty cleared |
| Jump to path | User | Type path in address bar, press Go | Tree navigates; invalid path → status message |
| Expand / collapse folders | User | Click folder summary | Children load lazily (one level) |
| Restore state | Dev/Admin | App starts; loads `/tmp/...-state.json` | Last open file + expanded dirs restored |

## Scope boundary

- **In scope**: tree browsing, file edit/view, save, state persistence, path navigation, image/binary handling.
- **Out of scope**: authentication, multi-user, file create/delete/rename, directory watching, WebSocket, server-side rendering.
