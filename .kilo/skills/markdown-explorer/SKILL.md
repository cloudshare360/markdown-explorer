---
name: markdown-explorer
description: Deep project context for agentic development of the markdown-explorer (server API, UI structure, conventions, UX polish)
---

# markdown-explorer skill

This skill gives an agent full working context for the markdown-explorer project so it can make changes quickly, verify them, and keep the UI professional — with minimal back-and-forth and low token usage.

## What this project is

A browser-based markdown explorer/editor. A Node HTTP server (`bin/markdown-explorer.js`) serves a single-page app (`public/index.html`) at `http://localhost:8088`. No build step, no runtime dependencies. Maintains a `docs/sdlc/` folder of reverse-engineered artifacts (requirements, design, implementation analysis, test plan, changelog) that all root documents are derived from.

## Server (bin/markdown-explorer.js)

Endpoints:

- `GET /api/tree?path=` → `{ path, children: [{type:'dir'|'file', name, path, lazy?}] }` — lazy, one level only. Root path is `''`.
- `GET /api/file?path=` → `{ path, content }` — reads file as utf8, 2MB cap.
- `PUT /api/file?path=` → saves content (text/plain body), 10MB cap → `{ ok, path, bytes }`.
- `GET|PUT /api/state` → `{ file, expanded[] }` — persisted to `/tmp/markdown-explorer-state.json`.
- `GET /` → `public/index.html`.

Path safety: `safePath()` rejects traversal outside root. Ignored names: dotfiles, `node_modules`, `.git`, `data`, `build`, `dist`, `target`, `.terraform`, `.kilo`, `*.tfstate*`.

## UI (public/index.html)

3-pane grid: tree (280px) | editor | preview.

- Tree: `<details>/<summary>` per dir, lazy-loaded children; files are `.file` divs with `data-path`; click opens file.
- Editor: `<textarea id="editor">`, `input` → debounced 150ms `render()`; `dirty` flag; Ctrl/Cmd+S saves; `beforeunload` confirm.
- Preview: marked.js + highlight.js; `language-mermaid` blocks → mermaid; `drawio` → draw.io viewer; binary → note div.
- Breadcrumbs (`#crumb-nav`): root segment labeled `Root`, last segment gets `active` class, full path always visible (header wraps, no ellipsis clipping on the crumb). Every segment opens its folder.
- Path jump: `#path-input` + **Go** button (`#path-go`); Enter also triggers `goToPath()`.
  - Valid dir → `openDir(p)`; valid file → `openFile(p)`.
  - Invalid path → `fallbackToCurrent(badPath)`: setStatus 'Not found', show current folder path (`openDir(curPath)` lists its files/folders), then render the first markdown file in the current folder if one exists.
- `#btn-up` goes one level up; at root it stays at root.
- Toolbar buttons `data-cmd` insert markdown at cursor/selection.
- `BINARY_EXT` = {pdf, docx, xlsx, pptx, xls, zip, png, jpg, jpeg, gif, svg, bmp}; `txt: null`. Binary files: alert + never load into editor (checked in `openFile` and state restore).

## Conventions (follow these)

- No code comments unless asked.
- All UI style lives in the `<style>` block of `public/index.html`.
- Keep changes small and verifiable; run `npm test` after touching server or shared logic.
- Verify server is running on 8088 before UI checks (`curl http://localhost:8088/`).

## UX / look-and-feel goals (optimize these)

- Professional, clean look: subtle borders, hover states, active selection colors, focus outlines, monospace editor, readable line height.
- Responsive-ish: grid with `minmax(0, 1fr)` so panes don't overflow; ellipsis truncation for long names.
- Fast: lazy tree, debounced render, no layout thrash; cache DOM refs.
- Accessible: button titles, keyboard (Ctrl+S, Enter on path input), scrollIntoView on navigation.

## Token-usage tips

- Prefer `read`/`grep`/`glob` over `cat`/`ls` for file inspection.
- Batch independent reads in one block.
- Run `node --test test/*` to self-verify instead of asking.
- Keep AGENTS.md and this skill concise; they are the project's shared context.

## Model selection (free tier)

This project runs on the Kilo free tier (`kilo-auto/free`, `small_model: openrouter/free`). Use the matching model per task type so quality stays high without burning credits:

| Task type | Recommended model / tier | Reasoning effort (variant) | Notes |
|---|---|---|---|
| Session setup, context compaction, commit messages, session titles | Auto Free / small model | `none` | Lightweight background tasks; configured via `small_model` |
| File inspection, grep/glob, simple lookups, README edits | Auto Free / Solar Mini 4.5 (free) | `none` or `low` | Fast, cheap, good for straightforward edits |
| Routine code edits, test generation, straightforward refactors | Auto Free / Solar Mini 4.5 (free) | `medium` | Balanced speed/capability for implementation work |
| Complex debugging, tracing failures, root-cause analysis | Auto Free / Nemotron 3 Ultra (free) | `medium` or `high` | Stronger reasoning for debugging; Debug mode |
| Architecture planning, repo reorganization, design decisions | Auto Free / INTELLECT-4 (free) | `high` or `max` | More capable reasoning for planning/architect tasks |
| Automated background tasks (CI scripts, tool runners) | Auto Free | — | No credits required; rotates through best free models |
| Playwright/e2e test authoring & fixing | Auto Free / Solar Mini 4.5 (free) | `medium` | UI interaction patterns are routine |
| Subagents (task tool) for parallel exploration | Auto Free | — | Subagents inherit unless overridden via `model`/`variant` |

### How to switch models per task

- CLI `task` tool: pass `model` and `variant` to select a specific model/reasoning effort for a subagent.
- `kilo run --model <model-id>` to switch the session model.
- Per-agent config in `kilo.jsonc`: `agent.<name>.model` for Code/Architect/Debug/Plan agents.
- Model precedence: session/agent pick → per-agent config → global config → org recommendation → Auto Free.

### Free model rate limits

Free models are rate-limited to 200 requests/hour. If you hit 429, switch to a different free model or wait. Check `kilo.ai/models` for the live free-model list.

### Recommended defaults for this project

- Default agent (`code`): Auto Free (`kilo-auto/free`), Solar Mini 4.5 `medium` variant for coding turns.
- Debug/root-cause: Nemotron 3 Ultra `medium`/`high`.
- Planning/reorg: INTELLECT-4 `high`/`max`.
- Background/small tasks: Auto Small / openrouter/free.

## Framework-to-LLM matrix

When adding frontend/backend frameworks to markdown-explorer, match the model to the framework and role:

| Framework | Role | Primary LLM | Secondary LLM | Notes |
|---|---|---|---|---|
| React (frontend) | UI components | Claude Sonnet 5.5 | GPT-6 Sol | General frontend coding |
| Next.js (frontend+backend) | App Router, API routes, server actions | Claude Fable 5.2 | GPT-6.3 Astra | Framework evals list this as highest first-attempt pass |
| Angular (frontend) | Components + TypeScript | Claude Sonnet 5.5 | GPT-6 Sol | Enterprise frontend alternative |
| Vue.js (frontend) | Components + TypeScript | Claude Sonnet 5.5 | Gemini Hydrogen | Lightweight full-stack option |
| Svelte (frontend) | Components + TypeScript | Claude Sonnet 5.5 | GPT-6 Sol | Integrated SvelteKit option |
| Node.js (backend) | Runtime/API | Claude Sonnet 5.5 | GPT-6 Sol | Runtime, not a frontend framework |
| Express.js (backend) | Lightweight API | Claude Sonnet 5.5 | GPT-6 Sol | Minimal backend |
| Fastify (backend) | High-performance API | Claude Sonnet 5.5 | GPT-6 Sol | Performance-focused backend |
| NestJS (backend) | Enterprise API / microservices | Claude Opus 5.5 | GPT-6.3 Astra | Structured backend, official AI agent skills |

**Recommended stack priorities:**

| Priority | Framework | Reason |
|---|---|---|
| 1 | React + TypeScript | Main frontend foundation |
| 2 | Next.js | Full-stack React development |
| 3 | NestJS | Structured enterprise backend |
| 4 | Express.js | Lightweight Node.js APIs |
| 5 | Angular | Enterprise frontend alternative |
| 6 | Fastify | High-performance backend alternative |
| 7 | Vue / Svelte | Additional framework exposure |

**Strongest recommendation:** Standardize primary development around React + Next.js + TypeScript + NestJS. Maintain Angular + Express as a second reference stack for enterprise projects.

**Important:** These model names are candidates to verify against your provider's current catalog. Check actual API availability through OpenRouter or your selected provider before configuring them. Markdown-explorer's current stack is deliberately framework-free (plain Node.js `http` + vanilla ES modules) so any framework can be swapped in later against the same JSON/raw API.

### Agent roles & recommended models

| Role | Model |
|---|---|
| Premium coding agent | Claude Opus 5.5 |
| Primary everyday coding | Claude Sonnet 5.5 |
| Complex independent reasoning | GPT-6.2 Astra |
| Fast routine changes | Claude Haiku 5.5 |
| Visual and multimodal exploration | Gemini Helium |


