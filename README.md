<p align="center"><img src="banner.svg" alt="Nexus Agent Runtime — multi-agent orchestration console" width="100%"/></p>

<p align="center">
  <img src="https://img.shields.io/badge/AI%20Agents-Multi--Agent%20System-0e7490?style=for-the-badge" alt="AI Agents"/>
  <img src="https://img.shields.io/badge/Agent%20Orchestration-LLM%20Workflow-0d9488?style=for-the-badge" alt="Agent Orchestration"/>
  <img src="https://img.shields.io/badge/No%20Build%20Step-Vanilla%20JS-155e75?style=for-the-badge" alt="No build step"/>
  <img src="https://img.shields.io/badge/License-MIT-0f172a?style=for-the-badge" alt="MIT License"/>
</p>

# Nexus Agent Runtime

**An open-source multi-agent system and agent orchestration console that runs entirely in your browser.**

Compose one goal. Nexus decomposes it into role subtasks and executes it across five specialised
**autonomous agents** — Planner, Researcher, Builder, Reviewer and Judge — with a live execution
timeline, written conflict resolution, and a per-agent token cost dashboard with a hard budget cap.

No API keys. No build step. No network calls. Open `index.html` and run a mission.

> Built for creators, indie developers and automation builders who want to *see* how an
> LLM workflow behaves — task decomposition, agent supervision, rejection loops and cost
> control — before wiring real model providers behind the same agent protocol.

---

## ✨ Features

> **Design:** premium dark aurora glass — gradient mesh on a near-black base, frosted panels with gradient borders, cyan/teal accents, animated agent status, tabular cost figures, responsive and `prefers-reduced-motion` aware.

| Feature | What it does |
|---|---|
| 🎯 **Task composer** | Enter a goal, pick agents, set a budget cap and speed |
| 🧩 **Task decomposition** | Goal is split into ordered subtasks by role with acceptance checks |
| 🤖 **Agent board** | Live cards: status (idle / working / blocked / done), current subtask, token ticker |
| 🧭 **Execution timeline** | Timestamped log of every step, rejection and ruling |
| ⏯ **Run controls** | Pause, resume and stop mid-mission without losing state |
| ⚖️ **Conflict resolution** | Reviewer can reject the Builder; the Judge rules with written reasoning, Builder revises once, Reviewer re-checks |
| 💸 **Cost dashboard** | Per-agent tokens + estimated USD, budget meter, automatic spend hold at the cap |
| 🗂 **Run history** | Runs persist in `localStorage`; export any report as JSON or Markdown |
| 🎬 **Preset scenarios** | One-click demos: content pipeline, trading research, e-commerce launch |

## 🚀 Quick start

```bash
git clone https://github.com/MisterYuvrajPathak/nexus-agent-runtime.git
cd nexus-agent-runtime
# open index.html in any modern browser — that's it
```

Or serve it locally for a cleaner URL:

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

Try a preset first (**Content pipeline** is the fastest way to see a Judge ruling),
then write your own goal. Lower the budget cap to `$0.05` to watch the runtime
hold spend mid-run.

## 🏗 Architecture

```mermaid
flowchart LR
    U[Operator goal] --> C[Task composer]
    C --> D[Decomposition<br/>js/agents.js]
    D --> E[Simulation engine<br/>js/engine.js]
    E --> P[🧭 Planner]
    E --> R[🔎 Researcher]
    E --> B[🛠️ Builder]
    B --> V[🧪 Reviewer]
    V -- reject --> J[⚖️ Judge]
    J -- binding ruling --> B
    V -- approve --> Done[✅ Mission complete]
    E --> Cost[💸 Cost dashboard<br/>budget cap + spend hold]
    E --> Store[🗂 Run history<br/>localStorage + export]
    E --> UI[Agent board + timeline<br/>js/ui.js]
```

The engine is a **pure state machine** (`createRun` → `next()` → events), deliberately
separated from DOM and timers. That means the same orchestration logic is unit-testable
in Node today and portable to a server or real LLM providers tomorrow.

```text
nexus-agent-runtime/
├── index.html            # Console UI + SEO meta + structured data
├── banner.svg            # Dark glass banner
├── css/styles.css        # Premium dark glass design system (cyan/teal)
├── js/
│   ├── agents.js         # Agent registry, pricing, presets, decomposition
│   ├── engine.js         # Deterministic run engine + conflict model
│   ├── store.js          # localStorage history + report export
│   ├── ui.js             # Rendering layer (board, timeline, costs)
│   └── app.js            # Timer, controls, wiring
├── docs/
│   ├── architecture.md   # Design decisions and data flow
│   ├── agent-protocol.md # How to plug in real LLM providers
│   └── roadmap.md        # Where this goes next
├── CONTRIBUTING.md
├── CHANGELOG.md
└── LICENSE               # MIT
```

## ⚖️ How conflict resolution works

Silent retry loops are how agent systems burn money. Nexus makes disagreement explicit:

1. **Reviewer** scores the Builder's output against the Planner's acceptance checks.
2. Below threshold → **rejection with specifics** (never vague praise, never silent loops).
3. **Judge** weighs evidence vs. delivery cost and issues a **binding written ruling**.
4. **Builder revises exactly once**, fixing only the ruled defects.
5. **Reviewer re-checks.** If it still fails, a human decides — the runtime stops spending.

## 💸 Cost model

Each role has a blended per-1K-token rate in `js/agents.js`. Token counts are estimated
per step with deterministic jitter, so the same goal always demos identically.
Hit the budget cap and the runtime **pauses itself** and asks the operator — it never
quietly overspends. Swap in your provider's real pricing in one place.

## ❓ FAQ

**Is this calling a real LLM?**
No. Nexus v1 is a deterministic simulation engine — ideal for learning, demos, UI work
and protocol design. `docs/agent-protocol.md` shows how to replace simulated steps with
real provider calls behind the identical event interface.

**Why vanilla JS with no framework?**
Zero install, zero build, opens from a file. The architecture (engine / store / ui / app)
maps cleanly onto React, Vue or a Node service when you outgrow it.

**Can I add my own agent?**
Yes — add one entry to `AGENTS` in `js/agents.js` and one decomposition rule.
The board, picker and cost dashboard pick it up automatically.

**Where is my data?**
Only in your browser's `localStorage`. Nothing leaves the machine.

## 🗺 Roadmap

- [ ] Real provider adapters (OpenAI / Anthropic / local models) behind the agent protocol
- [ ] Parallel subtask execution with dependency graph visualisation
- [ ] Human-in-the-loop approval gates per agent
- [ ] Import/export of agent teams as shareable JSON
- [ ] Cost forecasting before a run starts

Full detail in [`docs/roadmap.md`](docs/roadmap.md).

## 🤝 Contributing

Issues and pull requests are welcome — see [`CONTRIBUTING.md`](CONTRIBUTING.md).
Good first contributions: a new preset scenario, a new agent role, or a provider adapter.

## 📄 License

MIT — use it, fork it, ship it. See [`LICENSE`](LICENSE).

---

<p align="center"><sub>Built by <strong>Yuvraj Pathak</strong> · Independent developer · UI/UX, web tools & AI products · Lucknow, India</sub></p>
<p align="center"><sub>Keywords: ai agents · multi-agent system · agent orchestration · llm workflow · autonomous agents · task decomposition · conflict resolution · token cost dashboard</sub></p>

## 🚀 Try it in 30 seconds

```bash
git clone https://github.com/MisterYuvrajPathak/nexus-agent-runtime.git
cd nexus-agent-runtime
# open index.html in your browser — that's it, no build step
```

**First thing to try:** Pick a preset scenario (content pipeline / trading research / e-commerce launch), press run, and watch the Judge settle a real conflict.

## ⭐ Why star this repo?

Watch Planner, Researcher, Builder, Reviewer and Judge agents run a goal — with conflict resolution and live token cost.

- **Free & open source (MIT)** — use it, fork it, learn from it
- **No signup, no tracking** — everything runs locally in your browser
- **Readable vanilla code** — HTML/CSS/JS you can actually study, no framework magic

If this saved you time or taught you something, a ⭐ star helps other creators/developers discover it — and tells me to keep building tools like this. Issues and pull requests are welcome.

---
Built by [Yuvraj Pathak](https://github.com/MisterYuvrajPathak) — independent developer building UI/UX, web tools and AI products.
