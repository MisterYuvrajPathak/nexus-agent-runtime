# Contributing to Nexus Agent Runtime

Thanks for helping build open agent infrastructure.

## Ground rules
- No build step. Vanilla HTML/CSS/JS only — the repo must open from a file.
- Engine stays pure: no DOM, no timers, no network in `js/engine.js`.
- Every behavioural change updates `CHANGELOG.md`.

## Good first contributions
- A new preset scenario in `js/agents.js` (goal + agents + budget)
- A new agent role with decomposition rules
- A provider adapter following `docs/agent-protocol.md`
- Accessibility or responsive fixes in `css/styles.css`

## Before you open a PR
```bash
for f in js/*.js; do node --check "$f"; done
```
Then run one preset end-to-end in the browser and confirm the timeline,
cost dashboard and history all update.

## PR style
Small, focused, with a clear title. Explain *why*, not just *what*.
