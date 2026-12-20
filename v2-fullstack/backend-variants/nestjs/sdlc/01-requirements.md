# 01-requirements.md — NestJS Backend Variant

Reverse-engineered server requirements for the **NestJS backend variant** of markdown-explorer. Implements the shared API contract (`docs/URL-DESIGN.md`).

## Overview

Node.js HTTP API server built with **NestJS** (TypeScript, controllers + services). Structured, enterprise-grade alternative.

## Running & configuration

- `nest start` → `http://localhost:8088` (default) or `nest build && nest start`.
- Requires `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, TypeScript.

## Server requirements

Same API contract (all endpoints, safePath, binary probe, ranged reads, caps, state), implemented as NestJS controllers (`TreeController`, `FileController`, `RawController`, `StateController`, `StaticController`) and services.

## Model allocation (Kilo free tier)

| Task | Model | Variant |
|---|---|---|
| Controller/service implementation | Nemotron 3 Ultra | medium |
| Debug / root cause | Nemotron 3 Ultra | medium / high |
| Architecture / contract alignment | INTELLECT-4 | high |
