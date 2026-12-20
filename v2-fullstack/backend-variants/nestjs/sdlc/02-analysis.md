# 02-analysis.md — NestJS Backend Variant Analysis

Analysis of the NestJS variant modules.

## Modules

- `main.ts` — NestFactory bootstrap, port 8088.
- `app.module.ts` — module assembly.
- `controllers/tree.controller.ts` — `GET /api/tree`.
- `controllers/file.controller.ts` — `GET/PUT /api/file`.
- `controllers/raw.controller.ts` — `GET /api/raw`.
- `controllers/state.controller.ts` — `GET/PUT /api/state`.
- `services/tree.service.ts` — buildTree, ignored, safePath.
- `services/file.service.ts` — binary probe, readRange, utf8SafeLength, file read/write.
- `services/state.service.ts` — loadState, saveState.
- `static.service.ts` — serve frontend assets.

## Data flow

Same contract, NestJS controller → service → filesystem/state.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Controller/service implementation | Nemotron 3 Ultra | medium |
| Debug / root cause | Nemotron 3 Ultra | medium / high |
