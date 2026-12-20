# 01-requirements.md — Fastify Backend Variant

Reverse-engineered server requirements for the **Fastify backend variant** of markdown-explorer. Implements the shared API contract (`docs/URL-DESIGN.md`).

## Overview

Node.js HTTP API server built with **Fastify**. Schema-first, high-performance alternative to Express and v2-fullstack reference.

## Running & configuration

- `node server.js [folder] [-p port]` → `http://localhost:8088` (default).
- Requires `fastify` npm package.

## Server requirements

Same API contract as Express variant (all endpoints, safePath, binary probe, ranged reads, caps, state).

## Model allocation (Kilo free tier)

| Task | Model | Variant |
|---|---|---|
| Route implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium |
| Architecture / contract alignment | INTELLECT-4 | high |
