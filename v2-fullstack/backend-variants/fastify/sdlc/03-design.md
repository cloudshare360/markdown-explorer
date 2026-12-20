# 03-design.md — Fastify Backend Variant Design

High-level design of the Fastify variant. Schema-first, high-performance.

## Layered architecture

```
server.js (entry → Fastify app + listen)
├── plugin registration
├── GET /api/tree (schema: querystring)
├── GET/PUT /api/file (schema: querystring + body)
├── GET /api/raw (schema: querystring)
├── GET/PUT /api/state (schema: body)
└── static fallback
logic: same as Express variant
```

## Design decisions

1. Fastify schema-based request validation.
2. Async/await handlers.
3. Same contract as Express/reference.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Route design | Solar Mini 4.5 | medium |
