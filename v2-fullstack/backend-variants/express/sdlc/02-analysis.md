# 02-analysis.md — Express.js Backend Variant Analysis

Analysis of the Express variant modules, derived from `server.js`.

## Modules

- `server.js` — Express app factory `createApp(root)`, CLI `main(args)`, route registration.
- Routes: `/api/tree`, `/api/file` (GET/PUT), `/api/raw`, `/api/state`, `/favicon.ico`, static fallback (`*`).
- Logic inline: `ignored`, `safePath`, `buildTree`, `isBinaryBuffer`, `readRange`, `utf8SafeLength`, `loadState`, `saveState`.

## Data flow

```
client → Express router → safePath (403) → fs stat (404) → content logic
  → binary probe → range/plain mode → json(res) (Cache-Control: no-store)
PUT /api/file → express.text body → fs.writeFile → 200 {ok,path,bytes}
GET /api/state → loadState(); PUT → saveState()
```

## Differences from v2-fullstack reference

- Express middleware instead of manual `http` router; route registration via `app.get/put`.
- `express.text()` body parser for PUT (10 MB limit).
- Promise-based `fs.promises` instead of callbacks.
- Same contract, same behavior.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Route implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium |
