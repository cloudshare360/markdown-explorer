# 03-design.md — Next.js Frontend Variant Design

High-level design of the Next.js variant. App Router, React, TypeScript.

## Component structure (App Router)

```
app/
├── layout.tsx (root, CDN scripts)
├── page.tsx (client, 3-pane layout, state)
├── tree/Tree.tsx
├── editor/Editor.tsx
├── preview/Preview.tsx
├── toolbar/Toolbar.tsx
├── address/AddressBar.tsx
└── splitter/Splitter.tsx
lib/
├── api.ts (fetch wrappers)
└── state.ts (central state)
```

## Data fetching

- Client components call `NEXT_PUBLIC_API_BASE` endpoints via `fetch`.
- Optional Next.js API routes under `/api/*` proxy to backend.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| App Router design | Claude Fable 5.2 | — |
