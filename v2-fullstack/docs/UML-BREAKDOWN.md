# UML Diagram Methodology — Breaking Problem Statements into Solutions

How to decompose a problem statement into UML diagrams, mapped to diagram type and purpose. Each diagram answers a different question; together they form a complete design.

## The breakdown pipeline

```
Problem statement (requirements)
        |
        v
1. Use Case Diagram          WHO does WHAT (actors + goals)        -> scope & boundaries
        |
        v
2. Activity Diagram          HOW the workflow flows (process logic) -> behavior
        |
        v
3. Sequence Diagram          WHAT happens WHEN (interaction order)  -> dynamic behavior / API contracts
        |
        v
4. Collaboration Diagram     WHO talks to WHOM (object links)       -> structural messaging
        |
        v
5. Class Diagram             WHAT things EXIST (structure + data)   -> domain model / code skeleton
        |
        v
6. Component Diagram         HOW parts are PACKAGED (modules)       -> deployment units
        |
        v
7. State Diagram             HOW an object CHANGES over its life    -> lifecycle rules
        |
        v
8. Deployment Diagram        WHERE things RUN (infrastructure)      -> ops topology
```

## Diagram type cheat-sheet

| Diagram | Answers | When to use | markdown-explorer example |
|---|---|---|---|
| **Use Case** | What goals do actors have? | Start; define scope | User opens file, saves edit, browses tree |
| **Activity** | What is the step-by-step workflow? | Business logic / processes | Open file → probe binary → render preview |
| **Sequence** | What messages flow, in what order? | API contracts, UI↔server flow | GET /api/file → binary probe → 413 → chunked fetch |
| **Collaboration / Communication** | Which objects hold links and message each other? | Object structure + messaging | editor ↔ files.js ↔ api.js ↔ server routes |
| **Class** | What data/behavior does each thing have? | Domain model, code generation | File, Tree, Server, Route, State |
| **Component** | What are the deployable modules? | Packaging, boundaries | frontend/, backend/, node_modules |
| **State** | What states can a thing be in, and what triggers transitions? | Lifecycle | chunkedFile: idle → loading → eof |
| **Deployment** | Where do components run on physical infra? | Ops/infra | browser → Node server → filesystem |

## Applying it to a problem statement (worked example)

**Problem statement:** *"Users should be able to open large text files (>2 MB) read-only in paged chunks, scrolling to load more, without blocking the main thread on syntax highlighting."*

### Step 1 — Use Case (scope)
```
Actor: User
UC: Open large text file read-only in chunks
UC: Scroll to load next chunk
UC: Skip syntax highlight for chunked files
```

### Step 2 — Activity (workflow)
```
Open file → is size > 2MB? → yes → fetch first 64KB → render read-only →
scroll near bottom? → yes → fetch next chunk → append → repeat until EOF
```

### Step 3 — Sequence (interaction order)
See `v2-fullstack/docs/uml/sequence-open-chunked.md` (mermaid `sequenceDiagram`).

### Step 4 — Collaboration (object links)
See `v2-fullstack/docs/design/uml-collaboration.drawio` (draw.io; mermaid has no native collaboration diagram).

### Step 5 — Class (structure)
See `v2-fullstack/docs/uml/class-domain.md` (mermaid `classDiagram`).

### Step 6 — Component (packaging)
See `v2-fullstack/docs/uml/component-packaging.md` (mermaid `graph`/`component`).

### Step 7 — State (lifecycle)
See `v2-fullstack/docs/uml/state-chunked-file.md` (mermaid `stateDiagram-v2`).

### Step 8 — Deployment (infra)
See `v2-fullstack/docs/uml/deployment-topology.md` (mermaid `graph`).

## Rules of thumb

- **Start with Use Case** — don't draw interactions until you know the actors and goals.
- **Sequence before Collaboration** — sequence clarifies *order*; collaboration clarifies *who knows whom*. Derive collaboration from sequence.
- **Class last** — classes emerge from the nouns in use cases and the objects in sequences.
- **One diagram, one question** — if a diagram tries to answer two questions, split it.
- **Validate with code** — every class/sequence element should map to a real module, route, or function in the repo.

## Why markdown-explorer renders these natively

- `frontend/index.html` loads `mermaid@11.4.0` → `sequenceDiagram`, `classDiagram`, `stateDiagram-v2`, `graph TD` (component/deployment), `flowchart` (activity) all render in the preview pane.
- `draw.io` diagrams render via `GraphViewer` (`.mxgraph` + `data-mxgraph`) for types mermaid can't express (collaboration/communication, custom UML notation).
- No build step — drop a `.md` with a mermaid block or a `.drawio` file and open it in the editor.
