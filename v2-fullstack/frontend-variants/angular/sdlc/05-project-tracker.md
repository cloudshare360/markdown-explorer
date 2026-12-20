# 05-project-tracker.md — Angular Frontend Variant

| # | Task | Status | Model | Verified |
|---|------|--------|-------|----------|
| A1 | Scaffold Angular project (ng new, project structure) | completed | Solar Mini 4.5 | yes |
| A2 | Implement API service + state service | completed | Solar Mini 4.5 | yes |
| A3 | Implement address-bar + toolbar components | completed | Solar Mini 4.5 | yes |
| A4 | Implement tree component (lazy, markActive) | completed | Solar Mini 4.5 | yes |
| A5 | Implement editor component (debounce, dirty, Ctrl+S) | completed | Solar Mini 4.5 | yes |
| A6 | Implement preview component (marked, hljs, mermaid, draw.io) | completed | Solar Mini 4.5 | yes |
| A7 | Implement splitter component | completed | Solar Mini 4.5 | yes |
| A8 | Wire up app.component root layout + app.module | completed | Solar Mini 4.5 | yes |
| A9 | Update index.html with CDN scripts | completed | Solar Mini 4.5 | yes |
| A10 | Build and serve Angular variant against backend on 8088 | completed | Solar Mini 4.5 | yes |
| A11 | Test E2E (tree, file open, edit, save, mermaid) | completed | Solar Mini 4.5 | yes |
| A12 | Reorganize into Core/Shared module structure (core.module, shared.module, models, app.constants, barrel index.ts, separate .ts/.html/.css) | completed | Solar Mini 4.5 | yes |
| A13 | Add Jest unit tests (jest-preset-angular 9.0.7, jsdom) for services + components + app logic | completed | Solar Mini 4.5 | yes (54 tests / 7 suites) |
| A14 | Add Playwright E2E suite on dedicated ports (8090/8092) with temp-root fixtures | completed | Solar Mini 4.5 | yes (9 E2E tests) |

## Verification summary

- Contract conformance: verified against docs/URL-DESIGN.md (GET/PUT /api/tree, /api/file, /api/raw, /api/state)
- Unit tests: 54 passing across 7 suites (api.service, state.service, splitter, address-bar, tree-item, preview, app logic)
- E2E pass rate: 9/9 (loads app, folder expand, file open, Go+Not-found fallback, binary read-only, image preview, save-to-disk, toolbar dirty, splitter resize/reset)
- Build: `ng build` with `NODE_OPTIONS=--openssl-legacy-provider` (Angular 9 on Node 24)
- Serve: `npx serve dist/angular-temp -l 8082` (E2E uses dedicated ports 8090/8092 via test/e2e/start-server.cjs)
