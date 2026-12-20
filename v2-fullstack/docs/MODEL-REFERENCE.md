# Kilo Free Model Reference — markdown-explorer

Source: Kilo docs (model-selection, auto-model, gateway models & providers, cost controls, using Kilo for free).
This project runs on the Kilo free tier: `small_model: openrouter/free`, default agent `code` → Auto Free.

## Auto model tiers

| Tier | ID | Best for | Cost |
|---|---|---|---|
| Frontier | `kilo-auto/frontier` | Max capability (planning, architecture, deep debugging) | Paid (highest) |
| Efficient | `kilo-auto/efficient` | Lowest cost per task, difficulty-matched routing | Paid (lowest) |
| Free | `kilo-auto/free` | Best available free models, rotates server-side | Free |

Free models: 200 requests/hour rate limit (429 if exceeded). Check `kilo.ai/models` for live availability.

## Free models available via kilo

| Model | ID hint | Variants | Best for |
|---|---|---|---|
| Auto Free | `kilo-auto/free` | — | Default coding turns; rotates to best free model |
| Upstage: Solar Mini 4.5 (free) | `upstage/solar-mini-4.5` | none, low, medium, high | Routine edits, tests, simple refactors |
| LiquidAI: LFM3-1.7B (free) | `liquidai/lfm3-1.7b` | thinking | Lightweight reasoning |
| NVIDIA: Nemotron 3 Nano Omni (free) | `nvidia/nemotron-3-nano-omni` | instant, thinking | Fast multimodal/lite tasks |
| NVIDIA: Nemotron 3 Ultra (free) | `nvidia/nemotron-3-ultra` | none, medium, high | Complex debugging, root-cause analysis |
| NVIDIA: Nemotron 3.5 Lightning (free) | `nvidia/nemotron-3.5-lightning` | instant, thinking | Fast coding turns |
| NVIDIA: Nemotron 3.5 Super VL (free) | `nvidia/nemotron-3.5-super-vl` | instant, thinking | Vision-heavy tasks |
| OpenRouter Free Models Router | `openrouter/free` | — | Small model / background tasks |
| Prime Intellect: INTELLECT-4 (free) | `primeintellect/intellect-4` | low, high, max | Architecture, planning, design decisions |
| Recursive: Flint 1.1 (free) | `recursive/flint-1.1` | thinking | Thinking-heavy tasks |
| Recursive: Flint Latest (free) | `recursive/flint-latest` | thinking | Thinking-heavy tasks |
| ScaleDown: Toolcall (free) | `scaledown/toolcall` | — | Tool-calling workflows |
| ScaleDown: Toolcall Fast (free) | `scaledown/toolcall-fast` | — | Fast tool-calling |

## Recommended model per task (this project)

| Task type | Model | Variant (reasoning effort) |
|---|---|---|
| Session titles, commit messages, context compaction | Small model (`openrouter/free`) | none |
| File inspection, grep/glob, README edits | Solar Mini 4.5 (free) | none / low |
| Routine code edits, test generation, straightforward refactors | Solar Mini 4.5 (free) | medium |
| Complex debugging, failure tracing, root cause | Nemotron 3 Ultra (free) | medium / high |
| Architecture planning, repo reorg, design decisions | INTELLECT-4 (free) | high / max |
| Automated background tasks (CI, scripting) | Auto Free (`kilo-auto/free`) | — |
| Playwright/e2e authoring & fixing | Solar Mini 4.5 (free) | medium |
| Subagents (parallel exploration) | Auto Free | — |

## How to select a model

- `task` tool: pass `model` and `variant` to override for a subagent.
- `kilo run --model <model-id>` to switch session model.
- Per-agent in `kilo.jsonc`: `agent.<name>.model`.
- Precedence: session/agent pick → per-agent config → global config → org recommendation → Auto Free.

## Free model rate limits

200 requests/hour on free models. On 429, switch to another free model or wait.
