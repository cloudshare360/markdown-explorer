# 01-requirements.md — Angular Frontend Variant

Reverse-engineered functional/UI requirements for the **Angular frontend variant** of markdown-explorer. Consumes the shared API contract (`docs/URL-DESIGN.md`).

## Overview

Browser-based markdown explorer / editor SPA built with **Angular** (standalone components via CDN or npm, TypeScript). Three-pane layout: file tree (left), toolbar + textarea editor (middle), live preview (right).

## Running & configuration

- `ng serve` → `http://localhost:4200` (dev) or `ng build` (production).
- `API_BASE` environment token points to backend (default `http://localhost:8088`).

## UI requirements

Same functional requirements as React variant, implemented with Angular standalone components, services, and RxJS for async API calls.

## Model allocation (Kilo free tier)

| Task | Model | Variant |
|---|---|---|
| Component implementation | Solar Mini 4.5 | medium |
| Debug / root cause | Nemotron 3 Ultra | medium / high |
| Architecture / contract alignment | INTELLECT-4 | high |
