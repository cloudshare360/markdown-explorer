# 03-design.md — Angular Frontend Variant Design

High-level design of the Angular variant. Standalone components, TypeScript, RxJS.

## Component structure

```
app.component.ts/html (root, 3-pane layout)
├── tree.component.ts
├── editor.component.ts
├── preview.component.ts
├── toolbar.component.ts
├── address-bar.component.ts
└── splitter.component.ts
services/
├── api.service.ts (HttpClient)
└── state.service.ts (RxJS BehaviorSubject)
```

## State

- `BehaviorSubject` central state; components subscribe via `async` pipe or `subscribe`.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Component design | Solar Mini 4.5 | medium |
