# Activity Diagram — Open File Flow

Step-by-step workflow for opening any file (text, image, binary, large).

```mermaid
flowchart TD
    Start([User selects file]) --> IsDirty{Unsaved changes?}
    IsDirty -->|yes| Confirm[Show 'Discard unsaved changes?']
    Confirm -->|cancel| EndIdle[Stay on current file]
    Confirm -->|discard| Proceed[Proceed to open]
    IsDirty -->|no| Proceed
    
    Proceed --> IsImage{Is image file?}
    IsImage -->|yes| OpenImage[HEAD /api/raw<br/>read-only image preview]
    OpenImage --> Done
    
    IsImage -->|no| IsBinaryExt{Is binary extension?}
    IsBinaryExt -->|yes| ShowBinary[Read-only binary message]
    ShowBinary --> Done
    
    IsBinaryExt -->|no| FetchFile[GET /api/file?path=...<br/>plain mode]
    FetchFile --> TooLarge{HTTP 413<br/>File too large?}
    TooLarge -->|yes| OpenChunked[GET /api/file?offset=&limit=<br/>first 64 KB chunk]
    TooLarge -->|no| IsBinary{HTTP 415<br/>Binary not editable?}
    
    IsBinary -->|yes| ShowBinary
    IsBinary -->|no| LoadText[200 {path, content}<br/>load into editor]
    
    OpenChunked --> SetChunked[Set chunkedFile state<br/>read-only editor<br/>skip hljs]
    LoadText --> SetDirty[dirty = false<br/>render preview]
    SetChunked --> Render[render()<br/>markdown / code / draw.io]
    SetDirty --> Render
    Render --> Done[File displayed]
    
    Done --> Scroll{User scrolls<br/>near bottom?}
    Scroll -->|yes & !eof| LoadMore[GET next chunk<br/>append, preserve scroll]
    LoadMore --> SetChunked
    Scroll -->|no or eof| EndIdle
    
    style Start fill:#d5e8d4,stroke:#82b366
    style Done fill:#dae8fc,stroke:#6c8ebf
    style EndIdle fill:#fff2cc,stroke:#d6b656
    style OpenChunked fill:#f8cecc,stroke:#b85450
    style TooLarge fill:#f8cecc,stroke:#b85450
```

## Decision points

| Node | Question | Yes path | No path |
|---|---|---|---|
| `Unsaved changes?` | `state.dirty` | Confirm discard | Proceed |
| `Is image file?` | `isImage(path)` | Image preview | Continue |
| `Is binary extension?` | `BINARY_EXT[ext]` | Binary message | Fetch text |
| `File too large?` | HTTP 413 | Chunked paging | Plain read |
| `Binary not editable?` | HTTP 415 | Binary message | Load text |
| `Scroll near bottom?` | `scrollTop + clientHeight >= scrollHeight - 200` | Load more | Idle |
