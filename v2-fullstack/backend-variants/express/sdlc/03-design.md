# 03-design.md — Express.js Backend Variant Design

High-level design of the Express variant. Express.js middleware router.

## Layered architecture

```
bin/server.js (entry → createApp + listen)
├── createApp(root) → Express app
│   ├── middleware: Cache-Control no-store
│   ├── GET /api/tree → tree route
│   ├── GET/PUT /api/file → file route
│   ├── GET /api/raw → raw route
│   ├── GET/PUT /api/state → state route
│   ├── GET /favicon.ico → 204
│   └── GET * → static fallback (frontend/)
├── logic: ignored, safePath, buildTree, isBinaryBuffer, readRange, utf8SafeLength
└── state: loadState, saveState (/tmp/markdown-explorer-state.json)
```

## Design decisions

1. Express `app.get/put` route registration (vs manual http router in reference).
2. `express.text()` body parser for PUT (10 MB cap).
3. `fs.promises` async file ops.
4. Same `safePath` traversal guard as reference.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Route design | Solar Mini 4.5 | medium |
