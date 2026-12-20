# 02-analysis.md — Angular Frontend Variant Analysis

Analysis of the Angular variant modules.

## Modules

- `app.component.ts` / `app.component.html` — root layout, header, splitters.
- `tree.component.ts` — lazy folder expansion.
- `editor.component.ts` — textarea, debounced render, dirty flag.
- `preview.component.ts` — marked, hljs, mermaid, draw.io, binary/image.
- `toolbar.component.ts` — markdown insertion.
- `address-bar.component.ts` — path input, breadcrumb.
- `splitter.component.ts` — col-resize.
- `api.service.ts` — HttpClient fetchTree, fetchFile, fetchChunk, putFile, rawUrl, loadState, saveState.
- `state.service.ts` — central RxJS state (BehaviorSubject).

## Data flow

Same as React variant, Angular standalone components + RxJS observables for async API calls.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Component implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium |
