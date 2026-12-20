# 02-analysis.md — Fastify Backend Variant Analysis

Analysis of the Fastify variant modules.

## Modules

- `server.js` — Fastify app factory, route registration with schema validation.
- Routes: same as Express variant, with Fastify schema-based validation for query/body.

## Data flow

Same as Express variant, but Fastify schema validation (`schema: { querystring, body }`) and async/await handlers.

## Model allocation

| Task | Model | Variant |
|---|---|---|
| Route implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium |
