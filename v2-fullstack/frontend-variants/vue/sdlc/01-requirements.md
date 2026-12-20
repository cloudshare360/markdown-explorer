# 01-requirements.md — Vue.js Frontend Variant

Reverse-engineered functional/UI requirements for the **Vue.js frontend variant** of markdown-explorer. Consumes the shared API contract (`docs/URL-DESIGN.md`).

## Overview

Browser-based markdown explorer / editor SPA built with **Vue 3** (Composition API via CDN, no build step). Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right).

## Running & configuration

- Serve static files from `frontend-variants/vue/` on any static server.
- `VITE_API_BASE` / `API_BASE` points to backend (default `http://localhost:8088`).

## UI requirements

Same functional requirements as React variant, implemented with Vue 3 composition API (`ref`, `reactive`, `watch`, lifecycle hooks).

## Model allocation (Kilo free tier)

| Task | Model | Variant |
|---|---|---|
| Component implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium / high |
| Architecture / contract alignment | INTELLECT-4 | high |
