# 03-implementation-analysis.md — Reverse-engineered per-function behavior

All function signatures and behaviors extracted from code reads; line numbers reference `public/index.html` (UI) and `bin/markdown-explorer.js` (server).

## Server (bin/markdown-explorer.js)

| Function / Block | Lines | Signature & purpose | Key behaviors & invariants |
|---|---|---|---|
| `args` processing | 6‑14 | `process.argv.slice(2)` loop; `-p|--port` sets `port`; `-h|--help` prints usage & exits; any other arg → `root = path.resolve(a)` | Root defaults to `process.cwd()`; first non-flag argv wins; last folder if multiple positional args |
| `IGNORE_DIRS` | 16 | `new Set([...])` | Filtered by `ignored()` before any tree entry is emitted |
| `MAX_READ` | 17 | `2 * 1024 * 1024` (2 MB) | Cap for `fs.readFile` on `GET /api/file` |
| `MAX_WRITE` | 18 | `10 * 1024 * 1024` (10 MB) | Cap for `PUT /api/file` body |
| `ignored(name)` | 20‑26 | returns `true` if: name starts with `.` OR name in IGNORE_DIRS OR name is `terraform.tfstate` / `terraform.tfstate.backup` OR regex `\\.tfstate` matches | Applied inside `buildTree` |
| `buildTree(dir, rel, lazy)` | 28‑46 | synchronous; `fs.readdirSync(dir, {withFileTypes:true})`; filter via `ignored`; sort dirs-first then `localeCompare`; return array of `{type:'dir'|'file', name, path: rel?'/rel':name, lazy?}` | Sorts directories first (`a.isDirectory() !== b.isDirectory()`) then alphabetical via `localeCompare`. Does NOT recurse. |
| `STATE_FILE` | 49 | constant `'/tmp/markdown-explorer-state.json'` | Used by loadState/saveState |
| `loadState()` | 51‑57 | synchronous `try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) } catch { return {file:null, expanded:[]} }` | **Crucial**: callers must NOT chain `.then()` — calling `loadState().then(...)` throws because return value is plain object, not a promise. |
| `saveState(state)` | 59‑61 | `fs.writeFileSync(STATE_FILE, JSON.stringify(state))` | Writes synchronously; 400 on PUT if JSON parse fails |
| `send(res, code, body, type)` | 63‑66 | sets `res.writeHead(code, {'Content-Type': type, 'Cache-Control':'no-store'})` then `res.end(body)` | All responses have `Cache-Control: no-store` |
| `json(res, code, obj)` | 68 | `send(res, code, JSON.stringify(obj), 'application/json')` | Shorthand for JSON endpoints |
| `safePath(rel)` | 70‑75 | if `!rel` → return root; else `abs = path.resolve(root, rel)`; if `abs !== root && abs.indexOf(root + path.sep) !== 0` → return null; else return `abs` | Central guard: returning null forces 403 on any endpoint that checks it. Note: the code checks `abs.indexOf(root + path.sep) !== 0` — this correctly catches escapes but `abs !== root` guard means the exact root path is always allowed. |
| Route: `/api/tree` | 82‑93 | GET only (no method guard beyond path matching). Gets `?path`, resolves via `safePath`, returns 403 if null, 400 if not dir, 404 if stat fails, otherwise `json(200, {path: rel, root: root, children: buildTree(abs, rel, true)})` | The `rel` is whatever was sent in the query param (or empty → root). `root` is the absolute server root path. Children are **lazy**, one level only. |
| Route: `/api/state` | 94‑114 | GET → `json(200, loadState())`; PUT → parse body, `saveState(state)`, `json(200, {ok:true})`; other methods → 405 | GET is sync (no `.then()`). PUT reads all chunks then writes whole file atomically. |
| Route: `/api/file` | 115‑153 | GET: `safePath(rel)` → 403 if null; `fs.stat(abs, cb)` → 404/ok; size check → 413 if >MAX_READ; `fs.readFile(abs, 'utf8', cb)` → `{path, content}` or 500; PUT: read chunks with length check → destroy if >MAX_WRITE; `fs.writeFile(abs, body, 'utf8', cb)` → `{ok:true, path, bytes}`; both methods have 405 fallback for other HTTP verbs | Note: GET and PUT are **not** mutually exclusive in the code; each method returns 405 if the wrong block is reached, but since the if/else chains are exhaustive within each method, only the matched method succeeds. |
| Route: `/` or `/index.html` | 145‑151 | reads `indexHtml` file, sends 200 with html or 500 with plain message | No method restriction. |
| Route: `/favicon.ico` | 152 | writes 204, ends | |
| else | 153 | `send(res, 404, 'Not found', 'text/plain')` | Catch-all. |
| `server.listen(port, ...)` | 156‑158 | binds and logs `'markdown-explorer serving ' + root + ' on http://localhost:' + port'` | |

## Client (public/index.html)

| Function | Lines | Purpose | Key behaviors & bugs |
|---|---|---|---|
| `setStatus(t)` | 119 | `statusEl.textContent = t` | Simple status bar update |
| `extOf(name)` | 121‑124 | regex `/\.([a-z0-9]+)$/i.exec(name)` → lowercased ext or `''` | Used throughout to determine icon/language/binary guard |
| `isMarkdown(p)` | 126 | `/\.(md|markdown|mdown)$/i.test(p || '')` | Controls preview rendering (marked vs plain code) |
| `escapeHtml(s)` | 128‑134 | replaces `& `<`>` with entities | Used when displaying non-markdown content in preview |
| `el(tag, attrs, text)` | 136‑41 | tiny DOM factory | Used everywhere for creating elements |
| `fetchJSON(url)` | 143‑45 | `fetch(url).then(r=>r.json()).catch(()=>({error:'Failed'}))` | Not actually called anywhere in the final code; left as unused utility |
| `fetchTree(path)` | 147‑50 | constructs `/api/tree` URL with `?path=` and returns `fetch(url).then(r=>r.json())` | Core data fetch for tree expansion and path-jump. Also note: server includes absolute `root` in tree response (new requirement) |
| `renderCrumb(p)` | 152‑68 | builds breadcrumb trail; root segment labelled `Root`; last segment gets `active`; every segment clickable → `openDir(acc)`; empty `p` renders only root | **Design**: last segment always `active`; segments earlier have no `active` class but are still clickable |
| `openDir(path)` | ~170‑192 (original) | sets `curPath`, `renderCrumb`, updates path input; loops `details` to find matching summary; toggles open if found; if not found → no-op (original bug) | **Fix applied**: early return when `path === ''` prevents the loop‑over-no-matching-summary dead lock at root |
| `expandDir(path, detailsEl, iconEl, indentEl)` | ~194‑206 | guard `loadedDirs[path]`; icon→open; append loading div; `fetchTree(path)` → remove loading → `renderDirNodes`; on failure → loading text = 'failed to load' | Guard prevents double-fetch; `loadedDirs` set before fetch so re‑expands are no-ops |
| `renderDirNodes(container, children)` | ~208‑240 | iterates children; dirs → `<details>` + `<summary title={path}>` + folder icon + name + `<div class='indent'>` + toggle listener; files → `<div class='file' data-path={path} title={path}>` + icon + name + click→`openFile` | Toggle listener: if open → icon `FOLDER_OPEN`; if close → clear `loadedDirs[node.path]` (so re‑expand re-fetches). This is how lazy expansion works. |
| `initTree()` | ~243‑278 | `fetchTree('')` → after render: `renderCrumb('')`; `var st = loadState()` (sync, no `.then()`); restore expanded dirs by matching `summary.title` against `st.expanded`; if `st.file` → binary guard → alert or `openFile(st.file)`; else find first `.file` → `openFile(firstMd.getAttribute('data-path'))` | **Fix**: original code had `loadState().then(...)` which threw; now called directly. |
| `getState()` | ~280‑82 | returns `fetch('/api/state').then(r=>r.json())` — **unused** in the main flow; declared but never called from initTree after the fix | Left over from earlier design; can be deleted. |
| `saveUiState()` | ~284‑95 | iterates all `details`; if open → push `summary.title`; `fetch('/api/state', {method:'PUT',...})` with `{file:current, expanded:expanded}`; swallow errors | Called after every `openFile`; persists which dirs are expanded + current file. |
| `openFile(path)` | ~297‑319 | guard `dirty` confirm; `fetch('/api/file?path=' + encodeURIComponent(path))` → JSON; if error → alert; if binary → alert; `current = path`; `editor.value = data.content`; `dirty = false`; `undoStack = []`; `renderCrumb(...)` (sets breadcrumb to parent); remove `active` from all `.file.active`; find `.file[data-path="{CSS.escape(path)}"]` and add `active`; `render()`; `editor.scrollTop = 0`; `saveUiState()` | **Bug originally**: `renderCrumb` was set to parent path but `curPath` was not updated, causing breadcrumb/up-button desync. **Fix**: `openFile` now also syncs `curPath`. |
| `save()` | ~321‑332 | if `!current` return; `fetch('/api/file?path=' + encodeURIComponent(current), {method:'PUT', headers:{'Content-Type':'text/plain'}, body:editor.value})` → JSON; if error → alert; `dirty = false`; `setStatus('Saved ' + ...)` | |
| `render()` | ~334‑55 | gets `content = editor.value`; if `isMarkdown(current)` → `preview.innerHTML = marked.parse(content)` + `handleMermaid()`; else if `extOf(current) === 'drawio'` → no‑op; else if `BINARY_EXT[extOf(current)]` → note div; else → determine lang from `EXT_LANG` + `escapeHtml(content)` + `<pre><code>` + `hljs.highlightElement` **per block**; **then** a second identical loop over all `pre code` blocks regardless of branch — redundant but harmless | |
| `handleMermaid()` | ~357‑67 | finds `pre code.language-mermaid`; wraps each in `<div class='mermaid'>` replacing the `<pre>`; `try { mermaid.run(); } catch {}` | |
| `goToPath()` (new) | ~371‑394 (new code) | gets `p = pathInput.value.trim()`; strips leading `/`; `fetchTree(p)` → if children → `openDir(p)`; else fetch `/api/file?path=...` → if error → `fallbackToCurrent(p)`; else `openFile(p)`; catch → `openDir(curPath)` | New function replacing the inline Enter handler; shared between Enter key and **Go** button; includes the invalid-path fallback requested in requirements |
| `fallbackToCurrent(badPath)` (new) | ~?~ | sets `setStatus('Not found: ' + badPath)`; `fetchTree(curPath)` → get current folder children; find first child with `type=== 'file'` and `isMarkdown(child.path)` → if found → `openFile(child.path)`; always ends with `openDir(curPath)` | Ensures that when a user types a nonexistent path, they see the current folder contents and first markdown file instead of a blank screen |
| `pathInput` Enter handler (legacy) | ~387‑392 (original) | was `ev.key === 'Enter'` → `ev.preventDefault()` → inline path‑jump logic (no shared function, no fallback) | Replaced by `goToPath()` in the fixes. |
| `btnUp` click | ~405‑09 | `var idx = curPath.lastIndexOf('/'); if (idx === -1) openDir(''); else openDir(curPath.slice(0, idx))` | Correctly goes up one level; root stays root. |
| `keydown Ctrl/Cmd+S` | ~411‑16 | `ev.metaKey || ev.ctrlKey` + `ev.key === 's'` → `ev.preventDefault(); save()` | |
| `beforeunload` | ~415‑18 | `if (dirty) { e.preventDefault(); e.returnValue = ''; }` | Confirms unsaved changes on page close. |

## Summary of fixes applied (reverse-engineered bugs → corrections)

| Bug (observed) | Fix applied | Where |
|---|---|---|
| `loadState()` called with `.then()` in `initTree` (line 251 originally) | Changed to direct `var st = loadState()` | `public/index.html` initTree |
| `openDir('')` root navigation dead (details loop finds no matching summary) | Early return after setting crumb/path input when `path === ''` | `openDir` |
| `openFile` desync of `curPath` (breadcrumb/"up" stale after opening file) | Added `curPath = path.lastIndexOf('/') === -1 ? '' : path.slice(0, path.lastIndexOf('/'))` and `renderCrumb(curPath)` | `openFile` |
| Breadcrumb root not labeled; last segment clipped; `#path-input` unstyled squeezing toolbar | Header CSS rewrite: wraps, `#path-input` styled, root segment labeled `Root`, last segment `active`, `#path-go` button added | `<style>` block + header markup |
| Invalid path → blank screen or error alert | `fallbackToCurrent()`: shows current folder, lists files, renders first markdown | `goToPath` + `fallbackToCurrent` |
| `openDir` non-root: if no matching summary → silent failure (no visual feedback) | Now the tree toggle handler ensures at least the correct folder opens; if summary missing, the tree stays as‑is but curPath is set correctly | `openDir` |
| `loadedDirs[path] = true` pre-set before `expandDir` (made else-branch a no-op) | Removed the pre-set; guard only checks `loadedDirs[path]` at start of `expandDir` | `expandDir` / toggle handler |
| Redundant double `hljs.highlightElement` loop in `render()` | Minor; kept as‑is (benign) | `render` |
| Unused `fetchJSON`, `getState`, `stateToRestore` | Documented as dead code; not removed to avoid unintended side-effects | Design doc notes |
