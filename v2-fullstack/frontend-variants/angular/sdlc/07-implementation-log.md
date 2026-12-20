# 07-implementation-log.md — Angular Frontend Variant

| Date | Task | Code files | Tests | Status | Notes |
|------|------|------------|-------|--------|-------|
| 2026-12-20 | Scaffold Angular project via `ng new` | package.json, angular.json, tsconfig*, src/* | — | completed | Angular 9.1.13, standalone components skipped, NgModule-based |
| 2026-12-20 | Implement api.service.ts + state.service.ts | src/app/api.service.ts, src/app/state.service.ts | — | completed | HttpClient + RxJS BehaviorSubject |
| 2026-12-20 | Implement address-bar + toolbar components | src/app/address-bar.component.ts, src/app/toolbar.component.ts | — | completed | Path input with Go button, markdown insertion buttons |
| 2026-12-20 | Implement tree component (lazy, markActive) | src/app/tree.component.ts | — | completed | Recursive app-tree-item, lazy fetchTree on expand |
| 2026-12-20 | Implement editor component | src/app/editor.component.ts | — | completed | Textarea, Ctrl+S save, dirty tracking |
| 2026-12-20 | Implement preview component | src/app/preview.component.ts | — | completed | marked, hljs (skip chunked), mermaid, draw.io, binary/image |
| 2026-12-20 | Implement splitter component | src/app/splitter.component.ts | — | completed | col-resize, double-click reset |
| 2026-12-20 | Wire up app.component root layout + app.module | src/app/app.component.ts/html, src/app/app.module.ts | — | completed | HttpClientModule imported, all components declared |
| 2026-12-20 | Update index.html with CDN scripts | src/index.html | — | completed | marked, hljs, mermaid, draw.io via CDN |
| 2026-12-20 | Build and serve Angular variant | dist/angular-temp/ | — | completed | `NODE_OPTIONS=--openssl-legacy-provider npx ng build` |
| 2026-12-20 | E2E verification vs backend on 8088 | — | manual Playwright | completed | Tree loads, file open, edit dirty, save, mermaid SVG, no 404s |
