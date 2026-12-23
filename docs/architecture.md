# Architecture

Nexus Agent Runtime is split so the orchestration logic can be tested,
ported and eventually connected to real LLM providers without touching UI code.

## Layers

| Layer | File | Responsibility | Depends on |
|---|---|---|---|
| Registry | `js/agents.js` | Agent definitions, pricing, presets, goal decomposition | — |
| Engine | `js/engine.js` | Run state machine, conflict model, cost accounting, reports | Registry |
| Store | `js/store.js` | localStorage history, file export | — |
| UI | `js/ui.js` | DOM rendering: picker, board, timeline, costs, history | Registry (labels) |
| App | `js/app.js` | Timer, controls, event wiring | Engine, Store, UI |

## Engine contract

```js
const run = Engine.createRun({ goal, agents, budget });
while (run.status === "running" || run.status === "ready") {
  const events = Engine.next(run); // advance one step, get timeline events
}
const report = Engine.report(run); // serializable summary + events
```

- `next()` is synchronous and deterministic for a given goal + agent set.
- Pause/resume/stop are explicit state transitions, never timer hacks.
- Budget enforcement lives in the engine: at the cap, the run pauses itself
  and emits a warning event. The UI cannot accidentally overspend.

## Conflict model

Reviewer rejection → Judge ruling → one Builder revision → re-review.
Exactly one cycle per run in v1: legible demos, bounded cost, and a clear
escalation point to a human instead of infinite agent loops.

## Determinism

A small FNV-style hash seeds quality scores and token jitter from the goal
text, so screenshots, demos and tests are reproducible.
