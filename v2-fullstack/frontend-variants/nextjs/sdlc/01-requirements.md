# 01-requirements.md — Next.js Frontend Variant

Reverse-engineered functional/UI requirements for the **Next.js frontend variant** of markdown-explorer. Consumes the shared API contract (`docs/URL-DESIGN.md`).

## Overview

Browser-based markdown explorer / editor SPA built with **Next.js App Router** + React + TypeScript. Can either serve its own API routes (proxy to backend) or consume a separate backend. Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right).

## Running & configuration

- `next dev` → `http://localhost:3000` (dev) or `next build && next start` (production).
- `NEXT_PUBLIC_API_BASE` points to the backend (default `http://localhost:8088`).
- Optional: Next.js API routes under `/api/*` proxy to backend.

## UI requirements

Same as React variant (tree, editor, preview, toolbar, splitters, lazy tree, chunked paging, debounce 150ms, binary/read-only, state via `/api/state`), implemented with Next.js App Router server/client components.

## Model allocation (Kilo free tier)

| Task | Model | Variant |
|---|---|---|
| Next.js App Router implementation | Claude Fable 5.2 | — |
| Component implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium / high |
