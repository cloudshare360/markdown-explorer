# Framework Variants Plan — markdown-explorer

Build the same markdown explorer against multiple frontend + backend frameworks, all sharing the **single stable API contract** defined in `docs/URL-DESIGN.md`.

## Core principle

The backend API is the integration surface. Any frontend framework (React, Next.js, Vue, Angular) can consume it, and any backend framework (Express, Fastify, NestJS) can serve it — as long as each implements the contract in `docs/URL-DESIGN.md`.

No variant is required to use a build step; where possible, variants run via CDN (frontend) or plain Node + framework (backend) to match the project's no-build philosophy.

## Shared API contract (from URL-DESIGN.md)

| Method | Path | Query | Behavior |
|---|---|---|---|
| GET | `/` | — | Serve SPA |
| GET | `/api/tree` | `?path=` | Lazy one-level tree `{ path, root, children }` |
| GET | `/api/file` | `?path=` + `offset`/`limit` | Plain read (≤2 MB) or range mode; binary → 415; too large → 413 |
| PUT | `/api/file` | `?path=` + text/plain body | Save (≤10 MB) → `{ ok, path, bytes }` |
| GET | `/api/raw` | `?path=` | Raw bytes + content-type (≤25 MB) |
| GET/PUT | `/api/state` | — | `{ file, expanded }` persist |
| GET | `/favicon.ico` | — | 204 |

## Frontend variants

| Variant | Dir | Tech | Build | Notes |
|---|---|---|---|---|
| React | `frontend-variants/react/` | React + ReactDOM (CDN) + JSX via @babel/standalone | None | Proof of concept; no build step |
| Next.js | `frontend-variants/nextjs/` | Next.js App Router | `next dev` / `next build` | Full-stack React |
| Vue.js | `frontend-variants/vue/` | Vue 3 (CDN) | None | Composition API |
| Angular | `frontend-variants/angular/` | Angular (CDN) | None | Standalone components |

All frontend variants implement: tree (lazy), editor (debounced 150ms), preview (marked + hljs + mermaid + draw.io), path navigation, save, state restore, chunked large-file paging, binary/read-only handling.

## Backend variants

| Variant | Dir | Tech | Build | Notes |
|---|---|---|---|---|
| Express | `backend-variants/express/` | Express.js | None | Lightweight, middleware-based |
| Fastify | `backend-variants/fastify/` | Fastify | None | High-performance, schema-first |
| NestJS | `backend-variants/nestjs/` | NestJS | `nest start` / build | Structured, enterprise, controllers + services |

All backend variants implement: the full route table above, `safePath` traversal guard, binary probe (8 KB), ranged UTF-8-safe reads, 2/10/25 MB caps, `Cache-Control: no-store`, state persistence to `/tmp/markdown-explorer-state.json`.

## Implementation order (recommended)

1. **React frontend + Express backend** — proof of concept (lightweight, most common)
2. **Vue.js frontend + Fastify backend** — lightweight alternative pair
3. **Angular frontend + NestJS backend** — enterprise pair
4. **Next.js frontend** — full-stack React (can use its own API routes or proxy to backend)

Each variant pair is independently runnable and testable against the same contract.

## Testing

- Backend variants: replicate the Cucumber API scenarios (`backend/test/features/api.feature`) against each backend.
- Frontend variants: replicate the Playwright E2E suite (`frontend/test/e2e/app.spec.js`) against each frontend, served by its paired backend.
- Contract tests: verify every variant responds identically to the request/response matrix in `URL-DESIGN.md`.
