# 04-detailed-design.md — React Frontend Variant Detailed Design

Component/contract-level design.

## App component

- State: `current`, `dirty`, `chunkedFile`, `binaryFile`, `loadedDirs`, `curPath`, `rootPath`, `treeBase`
- Effects: init tree on mount, beforeunload listener, Ctrl/Cmd+S listener
- Renders Header, main (Tree/Editor/Preview), splitters

## Tree component

- Props: `path`, `loaded`, `onFileOpen`, `onDirOpen`
- Lazy: on dir expand, `fetchTree(path)`, set `loaded[path]=true`
- Rows: shared base padding, `.indent` nesting, `markActive` highlights current

## Editor component

- Props: `value`, `readOnly`, `dirty`, `onChange`, `onSave`
- `onInput`: setDirty, clear renderTimer, setTimeout(render, 150)
- Scroll: near bottom + chunked + !loading + !eof → loadMoreChunk

## Preview component

- `render()`: image → `` via rawUrl; binaryFile → note; markdown → `marked.parse` + handleMermaid; drawio → `GraphViewer.processElements()`; binary ext → note; else code block + `hljs.highlightElement` (skip if chunkedFile)
- `handleMermaid()`: replace `pre code.language-mermaid` with `.mermaid` div, `mermaid.run()`

## API hooks

- `fetchTree(path)` → GET `/api/tree?path=`
- `fetchFile(path)` → GET `/api/file?path=`
- `fetchChunk(path, offset, limit)` → GET `/api/file?path=&offset=&limit=`
- `putFile(path, content)` → PUT `/api/file?path=` (text/plain)
- `rawUrl(path)` → `/api/raw?path=`
- `loadState()` / `saveState()` → GET/PUT `/api/state`

## Error/status matrix

- 403 Forbidden path; 404 Not found; 413 File too large; 415 Binary not editable
- Status messages: "Editing (unsaved)", "Saved <time>", "Large file (N MB) — read-only"

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Component implementation | Solar Mini 4.5 | medium |
