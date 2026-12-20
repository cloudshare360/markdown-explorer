# 02-analysis.md — Vue.js Frontend Variant Analysis

Analysis of the Vue.js variant modules.

## Modules

- `index.html` — mount point `#app`, CDN Vue 3 + @vue/runtime-dom, marked, hljs, mermaid, draw.io.
- `main.js` — createApp, mount.
- `App.vue` — 3-pane layout, header, splitters, state.
- `Tree.vue` — lazy folder expansion.
- `Editor.vue` — textarea, debounced 150ms render, dirty flag.
- `Preview.vue` — marked, hljs, mermaid, draw.io, binary/image.
- `Toolbar.vue` — markdown insertion.
- `AddressBar.vue` — path input, breadcrumb.
- `Splitter.vue` — col-resize.
- `api.js` — fetchTree, fetchFile, fetchChunk, putFile, rawUrl, loadState, saveState.
- `state.js` — central reactive state.

## Data flow

Same as React variant, Vue 3 Composition API (`ref`, `reactive`, `watch`).

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Component implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium |
