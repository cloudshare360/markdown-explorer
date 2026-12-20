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

## Verification summary

- Contract conformance: verified against docs/URL-DESIGN.md (GET/PUT /api/tree, /api/file, /api/raw, /api/state)
- E2E pass rate: tree loads, file open, edit dirty, save, mermaid SVG renders, no 404s, no console errors
- Build: `ng build` with `NODE_OPTIONS=--openssl-legacy-provider` (Angular 9 on Node 24)
- Serve: `npx serve dist/angular-temp -l 8082`
