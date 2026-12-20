# Deployment Diagram — Runtime Topology

Where components run and how they connect.

```mermaid
graph TD
    subgraph User["User Machine (macOS/Linux/Windows)"]
        Browser[Web Browser<br/>localhost:8088]
    end

    subgraph Host["Host Process (single Node.js)"]
        Server[Node.js HTTP Server<br/>backend/bin/markdown-explorer.js<br/>port 8088]
        FS[(Filesystem root<br/>launch directory)]
        State[State file<br/>/tmp/markdown-explorer-state.json]
    end

    subgraph CDN["Public CDN (jsdelivr)"]
        Marked[marked 12.0.2]
        HLJS[highlight.js 11.9.0]
        Mermaid[mermaid 11.4.0]
        DrawIO[draw.io viewer v33.0.3]
    end

    Browser -->|HTTP GET /| Server
    Server -->|read/write| FS
    Server -.->|load/save| State
    Browser -->|script src| Marked
    Browser -->|script src| HLJS
    Browser -->|script src| Mermaid
    Browser -->|script src| DrawIO
    
    note right of Server : Single process.<br/>No container orchestration.<br/>Root = launch dir or CLI arg.<br/>Can run via start.sh / nodemon.
```

## Deployment characteristics

| Aspect | Value |
|---|---|
| Process model | Single Node.js process |
| Listening port | 8088 (configurable via `-p`) |
| Root directory | Launch dir, `MARKDOWN_EXPLORER_ROOT`, or CLI arg |
| State persistence | `/tmp/markdown-explorer-state.json` (local file) |
| External deps | CDN only (marked, hljs, mermaid, draw.io) |
| Container-ready | Yes — single process, no build step, port config via env/args |
| Scaling | Vertical (single user); not multi-user |

## Ops notes

- `start.sh` / `stop.sh` manage the pid file (`/tmp/markdown-explorer.pid`) and log (`/tmp/markdown-explorer.log`).
- `npm run dev` uses nodemon for auto-restart on server file changes.
- No database, no WebSocket, no auth — single-user local tool.
