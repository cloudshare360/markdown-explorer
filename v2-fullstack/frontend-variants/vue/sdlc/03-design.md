# 03-design.md — Vue.js Frontend Variant Design

High-level design of the Vue.js variant. Vue 3 Composition API via CDN, no build step.

## Component structure

```
App.vue (3-pane layout, state)
├── Tree.vue (lazy expansion)
├── Editor.vue (textarea, debounce 150ms)
├── Preview.vue (marked, hljs, mermaid, draw.io)
├── Toolbar.vue
├── AddressBar.vue
└── Splitter.vue
```

## State

- `reactive()` / `ref()` central state in `App.vue`, passed down via props/emits or provide/inject.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Component design | Solar Mini 4.5 | medium |
