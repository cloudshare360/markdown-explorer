# Variants Execution Plan — Sequence vs Parallel

Master execution plan for building markdown-explorer frontend + backend framework variants against the shared API contract (`docs/URL-DESIGN.md`).

## Overall model

```
Phase 0: Contract & SDLC scaffolding       (sequential, foundation)
Phase 1: Variant code + tests              (parallel across variants)
Phase 2: Cross-variant contract verification (sequential, integration)
Phase 3: Agentic meta-setup                (sequential, enable autonomous dev)
```

## Phase 0 — Foundation (sequential)

| # | Task | Model | Variant | Depends |
|---|------|-------|---------|---------|
| P0-1 | Freeze API contract (`docs/URL-DESIGN.md`) | INTELLECT-4 high | all | — |
| P0-2 | Create `VARIANTS-PLAN.md` | Solar Mini 4.5 medium | all | — |
| P0-3 | Create UML methodology + diagrams | INTELLECT-4 max | all | P0-1 |
| P0-4 | Create per-variant SDLC folders (7 variants × 7 docs) | Solar Mini 4.5 medium | all | P0-2 |
| P0-5 | Update agent metadata (`kilo.json`, `AGENTS.md`, `SKILL.md`) | Auto Free none | all | P0-4 |

## Phase 1 — Variant implementation (parallel across variants)

### Backend variants (independent, run in parallel)

| Variant | Dir | Tasks | Model | Depends |
|---|---|---|---|---|
| Express | `backend-variants/express/` | implement server.js + package.json, unit tests, contract tests | Solar Mini 4.5 medium | P0-5 |
| Fastify | `backend-variants/fastify/` | implement server.js + package.json, unit tests, contract tests | Solar Mini 4.5 medium | P0-5 |
| NestJS | `backend-variants/nestjs/` | implement controllers + services + main.ts, unit tests, contract tests | Nemotron 3 Ultra medium | P0-5 |

### Frontend variants (independent, run in parallel)

| Variant | Dir | Tasks | Model | Depends |
|---|---|---|---|---|
| React | `frontend-variants/react/` | implement index.html + React components, unit tests, E2E | Solar Mini 4.5 medium | P0-5 |
| Next.js | `frontend-variants/nextjs/` | implement App Router pages + API proxy, unit tests, E2E | Claude Fable 5.2 | P0-5 |
| Vue.js | `frontend-variants/vue/` | implement Vue 3 composition components, unit tests, E2E | Solar Mini 4.5 medium | P0-5 |
| Angular | `frontend-variants/angular/` | implement standalone components + services, unit tests, E2E | Solar Mini 4.5 medium | P0-5 |

### Parallel execution note

Backend variants are fully independent (different ports, separate processes). Frontend variants are fully independent. Backend and frontend of different variants can run concurrently. **All Phase 1 variant work can run in parallel** — only Phase 0 and Phase 2 are sequential.

## Phase 2 — Cross-variant contract verification (sequential)

| # | Task | Model | Depends |
|---|------|-------|---------|
| P2-1 | Run Cucumber API scenarios against each backend variant | Solar Mini 4.5 medium | Phase 1 complete |
| P2-2 | Run Playwright E2E against each frontend+backend pair | Solar Mini 4.5 medium | P2-1 |
| P2-3 | Contract conformance report (request/response matrix per variant) | INTELLECT-4 high | P2-2 |

## Phase 3 — Agentic meta-setup (sequential)

| # | Task | Model | Depends |
|---|------|-------|---------|
| P3-1 | Configure `kilo.json` per-variant agent model overrides | Auto Free none | Phase 2 |
| P3-2 | Create `/review worktree` command for variant branches | Solar Mini 4.5 low | P3-1 |
| P3-3 | Enable agentic development mode (autonomous loop) | INTELLECT-4 max | P3-2 |

## Sequence vs Parallel summary

```
SEQUENTIAL (critical path):
  Phase 0 (contract + SDLC + agent meta)
    → Phase 1 (variant code — all parallel internally)
    → Phase 2 (contract verification)
    → Phase 3 (agentic meta)

PARALLEL (within Phase 1):
  Backend: Express || Fastify || NestJS
  Frontend: React || Next.js || Vue.js || Angular
  Cross: any backend || any frontend (independent processes)
```

## Model allocation per task type (free tier)

| Task type | Recommended model | Variant | Reasoning effort |
|---|---|---|---|
| Architecture planning, repo reorg, contract design | INTELLECT-4 | all | high / max |
| Routine code edits, test generation, straightforward refactors | Solar Mini 4.5 | all | medium |
| Complex debugging, failure tracing, root cause | Nemotron 3 Ultra | NestJS (complex) | medium / high |
| Session titles, commit messages, context compaction | openrouter/free (small) | all | none |
| Automated background tasks, CI scripts | Auto Free (`kilo-auto/free`) | all | — |
| Next.js framework-specific code | Claude Fable 5.2 | Next.js | — |
| Subagents (parallel exploration) | Auto Free | all | — |

## Agent role mapping

| Role | Model | When used |
|---|---|---|
| Code agent | Solar Mini 4.5 medium | Routine implementation |
| Debug agent | Nemotron 3 Ultra medium | NestJS complexity, root cause |
| Plan agent | INTELLECT-4 max | Contract design, SDLC scaffolding |
| Small/background | openrouter/free none | Commit messages, titles |
