# 01-requirements.md — Express.js Backend Variant

Reverse-engineered server requirements for the **Express.js backend variant** of markdown-explorer. Implements the shared API contract (`docs/URL-DESIGN.md`).

## Overview

Node.js HTTP API server built with **Express.js**. Serves static frontend + JSON/raw file API rooted at one filesystem directory. Framework-based alternative to the v2-fullstack reference (plain Node `http`).

## Running & configuration

- `node server.js [folder] [-p port]` → `http://localhost:8088` (default), root = `process.cwd()`.
- `-p`/`--port` sets port; `-h`/`--help` prints usage; any other arg sets `root`.
- Requires `express` npm package (dev dependency: `nodemon`).

## Server requirements

Same API contract as v2-fullstack reference:
- `GET /api/tree` — lazy one-level listing (`{ path, root, children }`), `lazy: true` on dirs.
- `GET /api/file` — plain read (≤2 MB) or range mode (offset/limit); binary sniff → 415; too large → 413.
- `PUT /api/file` — save (≤10 MB) → `{ ok, path, bytes }`.
- `GET /api/raw` — raw bytes + content-type (≤25 MB).
- `GET|PUT /api/state` — persist `{ file, expanded }`.
- `GET /` — serve SPA `frontend/index.html`.
- `safePath()` rejects traversal outside root (403).
- Ignored dirs: `node_modules`, `.git`, `data`, `build`, `dist`, `target`, `.terraform`, `.kilo`, dotfiles, `*.tfstate*`.

## Model allocation (Kilo free tier)

| Task | Model | Variant |
|---|---|---|
| Route implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium |
| Architecture / contract alignment | INTELLECT-4 | high |
