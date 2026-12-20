# State Diagram — Chunked File Lifecycle

Lifecycle states of `state.chunkedFile` during a paged read of a large text file.

```mermaid
stateDiagram-v2
    [*] --> Idle : no chunked file open
    
    Idle --> Fetching : openChunked(path)<br/>size > MAX_READ (2 MB)
    
    Fetching --> Loaded : first chunk arrives<br/>(offset=0, limit=65536)
    Fetching --> Error : fetch fails / 413 / 415
    Fetching --> Idle : user cancels / opens other file
    
    Loaded --> Fetching : scroll near bottom<br/>!loading && !eof
    Loaded --> Idle : user opens another file
    Loaded --> [*] : EOF reached & user navigates away
    
    Fetching --> Loaded : subsequent chunk arrives<br/>nextOffset updated, eof flag set
    
    Error --> Idle : user dismisses / retries
    
    state Fetching {
        [*] → Requesting
        Requesting → Waiting : HTTP GET /api/file?offset=&limit=
        Waiting → [*] : chunk received
    }
    
    note right of Loaded : read-only editor<br/>hljs.highlightElement SKIPPED<br/>status: "loaded N MB (scroll for more)"
    
    note right of Fetching : spinner/loading flag<br/>guard prevents duplicate fetches
```

## State transitions

| From → To | Trigger | Guard |
|---|---|---|
| `Idle` → `Fetching` | `openChunked(path)` | `size > MAX_READ` (2 MB) |
| `Fetching` → `Loaded` | chunk response | `eof == false` |
| `Loaded` → `Fetching` | scroll near bottom | `!loading && !eof` |
| `Loaded` → `Idle` | open other file | — |
| `*` → `Error` | fetch / 413 / 415 | — |
| `Error` → `Idle` | dismiss / retry | — |

## Invariant

- At most one `Fetching` request in flight at a time (`loading` flag).
- `hljs.highlightElement` is skipped whenever `state.chunkedFile` is non-null (main-thread protection).
