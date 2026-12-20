# 04-detailed-design.md — Next.js Frontend Variant Detailed Design

App Router structure; client components for interactivity, server components where possible.

## page.tsx

- Central state, fetches tree/file/state from `NEXT_PUBLIC_API_BASE`
- Renders Header, Tree, Editor, Preview, splitters

## Tree/Editor/Preview/Toolbar/AddressBar/Splitter

Same contracts as React variant, implemented as Next.js client components ('use client').

## API layer

`lib/api.ts`: fetch wrappers to `NEXT_PUBLIC_API_BASE` endpoints.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| App Router impl | Claude Fable 5.2 | — |
| Component impl | Solar Mini 4.5 | medium |
