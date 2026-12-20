# Sequence Diagram — Open Large File in Chunks

Interaction order for opening a file that exceeds the 2 MB plain-read cap.
Actors/objects: User, Editor, files.js, api.js, Server (/api/file route), Filesystem.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant E as Editor (textarea)
    participant F as frontend/js/files.js
    participant A as frontend/js/api.js
    participant S as backend/src/routes/file.js
    participant FS as Filesystem

    U->>E: click file (big.txt, 2.25 MB)
    E->>F: openFile(path)
    F->>F: dirty? confirm discard
    F->>A: fetchFile(path)  GET /api/file?path=big.txt
    A->>S: HTTP GET
    S->>S: safePath (403 if outside root)
    S->>FS: stat(abs)
    FS-->>S: size = 2250000
    S->>FS: readRange(0, 8192)  binary probe
    FS-->>S: probe buffer
    S->>S: isBinaryBuffer(probe) → false
    S-->>A: 413 { error:'File too large', size, max }
    A-->>F: 413 File too large
    F->>F: openChunked(path)
    F->>A: fetchChunk(path, 0, 65536)  GET /api/file?offset=0&limit=65536
    A->>S: HTTP GET (range mode)
    S->>FS: readRange(0, 65536)
    FS-->>S: 64 KB buffer
    S->>S: utf8SafeLength (byte-exact)
    S-->>A: 200 { content, nextOffset:65536, size:2250000, eof:false }
    A-->>F: chunk #1 (64 KB)
    F->>E: set value read-only, render (skip hljs for chunkedFile)
    F->>F: updateChunkStatus "loaded 64 KB (scroll for more)"

    alt User scrolls near bottom
        E->>F: editor scroll event (scrollTop + clientHeight >= scrollHeight - 200)
        F->>F: chunkedFile.loading? → guard; eof? → stop
        F->>F: loading = true
        F->>A: fetchChunk(path, nextOffset, 65536)
        A->>S: HTTP GET (range mode)
        S->>FS: readRange(nextOffset, min(limit, size-offset))
        FS-->>S: next 64 KB buffer
        S-->>A: 200 { content, nextOffset, size, eof }
        A-->>F: chunk #N
        F->>E: append content, preserve scrollTop
        F->>F: loading = false; update nextOffset; eof flag
        F->>F: updateChunkStatus
    end

    note over F,E: hljs.highlightElement SKIPPED while chunkedFile set<br/>→ avoids main-thread block on large content
```
