# 06-execution-plan.md — Execution plan derived from tasks

## Process loop (per task)

For each pending task (from `docs/sdlc/05-project-tracker.md`), the loop is:

1. **Evaluate requirements** — confirm `docs/sdlc/01-requirements.md` covers the behavior; update if the interaction revealed a gap.
2. **Analysis → design check** — confirm `docs/sdlc/02-analysis.md` / `docs/sdlc/03-design.md` still describe reality; update if implementation drifts.
3. **Create task record** — in `docs/sdlc/07-implementation-log.md`: task ID, goal, code files touched.
4. **Implement code** — make changes in `bin/markdown-explorer.js` or `public/index.html`.
5. **Write unit tests** — `test/unit/*.test.js` for pure functions.
6. **Write integration tests** — `test/integration/*.test.js` when server endpoints or network-like behavior are involved.
7. **Run tests** — `npm test` (node --test test/). Fix failures until green.
8. **Mark complete** — set status to `completed` in `docs/sdlc/05-project-tracker.md`, close record in `docs/sdlc/07-implementation-log.md`.
9. **Loop** — proceed to the next pending task; when all tasks are completed, end-to-end implementation is done.

## Order of execution

| Step | Task | Work |
|------|------|------|
| 1 | T1 | Toolbar `data-cmd` handlers + unit tests |
| 2 | T2 | Remove redundant double highlight loop + render unit test |
| 3 | T3 | Remove dead code (`fetchJSON`, `getState`, `stateToRestore`, `undoStack`) + unit tests |
| 4 | T4 | Create `test/` suite (unit + integration) + make `npm test` green |

Exit condition: all tasks in `docs/sdlc/05-project-tracker.md` marked `completed`.
