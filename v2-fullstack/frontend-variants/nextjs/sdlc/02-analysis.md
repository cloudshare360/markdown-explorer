# 02-analysis.md — Next.js Frontend Variant Analysis

Analysis of the Next.js variant modules.

## Modules

- `app/layout.tsx` — root layout, CDN script imports (marked, hljs, mermaid, draw.io).
- `app/page.tsx` — client component: 3-pane layout, header, splitters, state.
- `app/tree/Tree.tsx` — lazy folder expansion, `fetchTree`.
- `app/editor/Editor.tsx` — textarea, debounced 150ms render, dirty flag, Ctrl+S.
- `app/preview/Preview.tsx` — marked, hljs (skip chunked), mermaid, draw.io, binary/image.
- `app/toolbar/Toolbar.tsx` — markdown insertion buttons.
- `app/address/AddressBar.tsx` — path input, breadcrumb, up button.
- `app/splitter/Splitter.tsx` — col-resize.
- `lib/api.ts` — fetchTree, fetchFile, fetchChunk, putFile, rawUrl, loadState, saveState.
- `lib/state.ts` — central state object.

## Data flow

Same as React variant, with Next.js App Router (server/client component boundary). API calls go to `NEXT_PUBLIC_API_BASE`.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| App Router implementation | Claude Fable 5.2 | — |
| Component implementation | Solar Mini 4.5 | medium |
