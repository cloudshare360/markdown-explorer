# SDLC Artifacts — Markdown Explorer v2 Fullstack

Reverse-engineered Software Development Life Cycle documentation for the **v2-fullstack** application, maintained as a strict pipeline:

```
interaction → 01-requirements.md → 02-analysis.md → 03-design.md
            → 04-tasks.md → 05-project-tracker.md → 06-execution-plan.md
            → implementation (backend src + frontend js + tests)
            → 07-implementation-log.md (task closure) → mark complete in 05-project-tracker.md
            → loop until end-to-end implementation is complete
```

Scope: the v2 fullstack application — Node HTTP backend (`backend/bin/markdown-explorer.js` → `backend/src/`) and browser SPA (`frontend/index.html` + `frontend/js/*` ES modules). No framework; plain Node built-ins and vanilla ES modules.

## How inputs are captured (per interaction)

1. Track and observe the interaction.
2. Evaluate `01-requirements.md` and modify it accordingly (new behavior → requirement).
3. Update the downstream documents based on the requirements document, in order:
   - `02-analysis.md` — code/behavior analysis derived from requirements
   - `03-design.md` — design derived from analysis
   - `04-tasks.md` — tasks derived from design
   - `05-project-tracker.md` — task statuses (pending / in_progress / completed / blocked)
   - `06-execution-plan.md` — execution plan derived from tasks
4. Implement each task: code, unit tests, integration tests (if applicable).
5. Once everything passes, mark the task complete in `05-project-tracker.md` and close the record in `07-implementation-log.md`.
6. Loop until all tasks are complete → end-to-end implementation done.

## Folder map

| # | Document | Purpose |
|---|----------|---------|
| 01 | `01-requirements.md` | Functional/UI/server requirements (evaluated & updated each interaction) |
| 02 | `02-analysis.md` | Reverse-engineered per-function/per-module behavior analysis |
| 03 | `03-design.md` | Architecture + design decisions + known gaps |
| 04 | `04-tasks.md` | Task list derived from requirements/analysis/design |
| 05 | `05-project-tracker.md` | Task statuses and verification summary |
| 06 | `06-execution-plan.md` | Per-task execution loop and exit condition |
| 07 | `07-implementation-log.md` | Per-task implementation records (code + tests + status) |

## Related docs

- `../SPECIFICATION.md` — detailed ID-tagged specification (SRV-*/UI-*/NFR-*) for v2-fullstack.
- `../MODEL-REFERENCE.md` — model selection guidance.

## Current state

All tasks complete. Verification: backend Jest 58/58, frontend Jest 9/9, Cucumber 17 scenarios / 169 steps, Playwright E2E 10/10. The loop is closed until a new interaction arrives.