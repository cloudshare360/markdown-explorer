# 03-design.md — NestJS Backend Variant Design

High-level design of the NestJS variant. Controllers + services, TypeScript.

## Layered architecture

```
main.ts (NestFactory bootstrap, port 8088)
app.module.ts (module assembly)
controllers/
├── tree.controller.ts (GET /api/tree)
├── file.controller.ts (GET/PUT /api/file)
├── raw.controller.ts (GET /api/raw)
├── state.controller.ts (GET/PUT /api/state)
└── static.controller.ts (serve frontend/)
services/
├── tree.service.ts (buildTree, ignored, safePath)
├── file.service.ts (binary probe, readRange, read/write)
└── state.service.ts (loadState, saveState)
```

## Design decisions

1. NestJS decorators (`@Controller`, `@Get`, `@Put`, `@Query`, `@Body`).
2. Services encapsulate business logic; controllers handle HTTP.
3. Same contract as Express/reference.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Controller/service design | Nemotron 3 Ultra | medium |
