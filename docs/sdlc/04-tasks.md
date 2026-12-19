# 04-tasks.md — Tasks derived from requirements/design

All tasks from `docs/sdlc/01-requirements.md`, `docs/sdlc/02-analysis.md`, and `docs/sdlc/03-design.md` have been addressed.

## Completed tasks (C1–C6)

| ID | Task | Based on | Result |
|----|------|----------|--------|
| C1 | Fix root crash: `loadState()` called with `.then()` despite being synchronous | 01-requirements UI; 02-analysis (sync vs promise) | Applied in `public/index.html` initTree |
| C2 | Fix root navigation dead in `openDir('')` | 01-requirements navigation; 03-design gap | Applied in `public/index.html` openDir |
| C3 | Fix `curPath` desync in `openFile()` | 01-requirements UI; 03-design gap | Applied in `public/index.html` openFile |
| C4 | Breadcrumb root labeled `Root`, full path visible, last segment `active`, header wraps | 01-requirements UI; 03-design gap | Applied in `<style>` block + `renderCrumb` |
| C5 | Add **Go** button next to path input; shared `goToPath()` for Enter/Go | 01-requirements UI gap | Applied in `public/index.html` markup + JS |
| C6 | Invalid-path fallback: show current folder, list files, render first markdown file | 01-requirements UI gap | Applied in `public/index.html` `fallbackToCurrent` |

## Completed tasks (T1–T4)

| ID | Task | Based on | Code changes |
|----|------|----------|--------------|
| T1 | Implement toolbar `data-cmd` button handlers (insert markdown at cursor/selection) | 03-design "Known gaps: toolbar stubs"; 01-requirements UI | `public/index.html` — added `snippetFor()`, `insertMarkdownAtCursor()`, click wiring; 7/7 `npm test` pass |
| T2 | Remove redundant double `hljs.highlightElement` loop in `render()` | 02-analysis (highlight duplication) | `public/index.html` — removed post-if/else duplicate loop |
| T3 | Remove dead code (`fetchJSON`, `getState`, `stateToRestore`, `undoStack`) | 02-analysis (unused leftovers) | `public/index.html` + `bin/markdown-explorer.js` — removed all four; added `module.exports` |
| T4 | Create test suite under `test/` so `npm test` runs unit + integration tests | 04-tasks itself; AGENTS.md testing note | Created `test/server-functions.test.js` + `test/server-api.test.js`; `package.json` `"test": "node --test test/*.js"`; 7/7 tests pass |

| T5 | start.sh defaults root to the invocation directory (`$PWD`) instead of a hardcoded path | 01-requirements (Args & root: default to opened location) | start.sh — `ROOT="${MARKDOWN_EXPLORER_ROOT:-$PWD}"` |
| T6 | Expose absolute root path in `/api/tree` response (`root` field) | 01-requirements (New requirement: /api/tree includes root) | bin/markdown-explorer.js — added `root` field to tree JSON |
| T7 | UI shows actual root location: tree root-label displays absolute root path; breadcrumb root segment title shows full path | 01-requirements (New requirement: root location display) | public/index.html — root label + `rootPath` breadcrumb title |

All tasks completed → end-to-end implementation loop closed.
