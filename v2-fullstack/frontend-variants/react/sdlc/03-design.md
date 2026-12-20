# 03-design.md — React Frontend Variant Design

High-level design of the React variant. Vanilla React + ReactDOM via CDN, JSX via @babel/standalone, no build step.

## Component tree

```
App
├── Header (btn-up, path-input, path-go, crumb-nav, status, save)
├── main (3-pane)
│   ├── Tree (lazy, markActive)
│   ├── Editor (textarea, dirty, debounce 150ms render)
│   └── Preview (marked, hljs skip chunked, mermaid, draw.io, binary, image)
├── Toolbar (data-cmd buttons)
└── Splitter (col-resize, double-click reset)
```

## State management

Central React state (useState/useReducer) in `App`:
- `current`, `dirty`, `chunkedFile`, `binaryFile`, `CHUNK_SIZE`, `loadedDirs`, `curPath`, `rootPath`, `treeBase`
- Lifted up so Tree, Editor, Preview, AddressBar all read from single source.

## API layer

Custom hooks wrapping `fetch`:
- `useFetchTree`, `useFetchFile`, `useFetchChunk`, `usePutFile`, `useRawUrl`, `useStateStore`

## Key design decisions

1. **No build step**: CDN React + @babel/standalone JSX in browser.
2. **Debounced render**: 150ms before preview re-render (matches v2-fullstack).
3. **Chunked paging**: skip `hljs.highlightElement` when `chunkedFile` set.
4. **Lazy tree**: one level per expand, `lazy` flag on dirs.
5. **Shared contract**: same `docs/URL-DESIGN.md` endpoints as all variants.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Component design | Solar Mini 4.5 | medium |
